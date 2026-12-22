const { loadDb } = require("./_lib/store");
const { getSessionUser, readBody, sendJson } = require("./_lib/auth");
const { checkRateLimit, validateOrigin, sanitizePlainText } = require("./_lib/security");
const { getSupabaseConfig } = require("./_lib/supabase");

function isAdminUser(user) {
  return String(user && user.role ? user.role : "").toLowerCase() === "admin";
}

function isSupabaseConfigured() {
  const cfg = getSupabaseConfig();
  return Boolean(cfg && cfg.baseUrl && cfg.secret);
}

async function supabaseRequest(path, options = {}) {
  const cfg = getSupabaseConfig();
  try {
    const res = await fetch(`${cfg.baseUrl}${path}`, {
      ...options,
      headers: {
        apikey: cfg.secret,
        Authorization: `Bearer ${cfg.secret}`,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  } catch {
    const err = new Error("Database service unavailable.");
    err.status = 502;
    throw err;
  }
}

async function rpc(name, params) {
  const { status, data } = await supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(params || {}),
  });
  if (status < 200 || status >= 300) {
    const isUpstream = status >= 500;
    const msg = isUpstream ? "Database service error." : ((data && (data.message || data.error)) || `RPC ${name} failed`);
    const err = new Error(msg);
    err.status = isUpstream ? 502 : (status >= 400 && status < 500 ? status : 400);
    throw err;
  }
  return data;
}

module.exports = async function handler(req, res) {
  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, { error: "Community backend requires Supabase configuration." });
  }

  try {
    if (req.method === "GET") {
    const url = new URL(req.url, "http://localhost");
    const resource = url.searchParams.get("resource") || "questions";

    if (resource === "questions") {
      const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit")) || 20));
      const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
      const { status, data } = await supabaseRequest(
        `/rest/v1/community_questions?status=eq.published&order=created_at.desc&limit=${limit}&offset=${offset}&select=id,author_id,title,description,category,tags,status,accepted_answer_id,created_at,updated_at`
      );
      return sendJson(res, status === 200 ? 200 : 500, { questions: Array.isArray(data) ? data : [], limit, offset });
    }

    if (resource === "question") {
      const id = Number(url.searchParams.get("id"));
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: "Valid question id is required." });
      const { status, data } = await supabaseRequest(
        `/rest/v1/community_questions?id=eq.${id}&status=eq.published&select=id,author_id,title,description,category,tags,status,accepted_answer_id,created_at,updated_at`
      );
      if (status !== 200 || !Array.isArray(data) || !data[0]) {
        return sendJson(res, 404, { error: "Question not found." });
      }
      const { status: ansStatus, data: answers } = await supabaseRequest(
        `/rest/v1/community_answers?question_id=eq.${id}&order=is_accepted.desc,created_at.asc&select=id,question_id,author_id,content,is_accepted,created_at,updated_at`
      );
      if (ansStatus !== 200 || !Array.isArray(answers)) {
        return sendJson(res, 502, { error: "Failed to load answers." });
      }
      let sessionUser = null;
      if (String(req.headers && req.headers.cookie ? req.headers.cookie : "").includes("rt_session=")) {
        const db = await loadDb();
        sessionUser = getSessionUser(req, db);
      }
      const { status: qvStatus, data: qVotes } = await supabaseRequest(
        `/rest/v1/community_votes?target_type=eq.question&target_id=eq.${id}&select=user_id,value`
      );
      if (qvStatus !== 200 || !Array.isArray(qVotes)) {
        return sendJson(res, 502, { error: "Failed to load question votes." });
      }
      const qScore = qVotes.reduce((sum, v) => sum + (Number(v.value) || 0), 0);
      const qMyVote = sessionUser ? (qVotes.find((v) => v.user_id === sessionUser.id)?.value || 0) : 0;

      const ansIds = answers.map((a) => a.id).filter(Boolean);
      let aVoteList = [];
      if (ansIds.length) {
        const { status: avStatus, data: avData } = await supabaseRequest(
          `/rest/v1/community_votes?target_type=eq.answer&target_id=in.(${ansIds.join(",")})&select=target_id,user_id,value`
        );
        if (avStatus !== 200 || !Array.isArray(avData)) {
          return sendJson(res, 502, { error: "Failed to load answer votes." });
        }
        aVoteList = avData;
      }
      const enrichedAnswers = answers.map((a) => {
        const rows = aVoteList.filter((v) => v.target_id === a.id);
        return {
          ...a,
          voteScore: rows.reduce((sum, v) => sum + (Number(v.value) || 0), 0),
          myVote: sessionUser ? (rows.find((v) => v.user_id === sessionUser.id)?.value || 0) : 0,
        };
      });

      let bookmarked = false;
      if (sessionUser) {
        const { status: bmStatus, data: bmData } = await supabaseRequest(
          `/rest/v1/community_bookmarks?user_id=eq.${encodeURIComponent(sessionUser.id)}&question_id=eq.${id}&select=id`
        );
        if (bmStatus !== 200 || !Array.isArray(bmData)) {
          return sendJson(res, 502, { error: "Failed to load bookmark state." });
        }
        bookmarked = bmData.length > 0;
      }

      return sendJson(res, 200, {
        question: { ...data[0], voteScore: qScore, myVote: qMyVote, bookmarked },
        answers: enrichedAnswers,
      });
    }

    if (resource === "quizzes") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_quizzes?is_active=eq.true&order=id.asc&select=id,title,category,difficulty,community_quiz_questions(id,prompt,sort_order,community_quiz_options(id,label))"
      );
      if (status !== 200 || !Array.isArray(data)) {
        return sendJson(res, 502, { error: "Failed to load quizzes." });
      }
      const quizzes = data.map((q) => ({
        ...q,
        questionCount: Array.isArray(q.community_quiz_questions) ? q.community_quiz_questions.length : 0,
      }));
      return sendJson(res, 200, { quizzes });
    }

    if (resource === "quiz_attempts") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      const { status, data } = await supabaseRequest(
        `/rest/v1/community_quiz_attempts?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=50&select=id,quiz_id,score,total_questions,points_awarded,created_at`
      );
      if (status !== 200 || !Array.isArray(data)) {
        return sendJson(res, 502, { error: "Failed to load quiz attempts." });
      }
      return sendJson(res, 200, { attempts: data });
    }

    if (resource === "rewards") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_rewards?is_active=eq.true&order=point_cost.asc&select=id,title,description,point_cost,stock"
      );
      if (status < 200 || status >= 300) {
        return sendJson(res, 502, { error: "Could not load rewards." });
      }
      return sendJson(res, 200, { rewards: Array.isArray(data) ? data : [] });
    }

    if (resource === "redemptions") {
      if (!String(req.headers && req.headers.cookie ? req.headers.cookie : "").includes("rt_session=")) {
        return sendJson(res, 401, { error: "Authentication required." });
      }
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      const { status, data } = await supabaseRequest(
        `/rest/v1/community_reward_redemptions?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&select=id,reward_id,points_spent,reference_code,status,created_at,community_rewards(title)`
      );
      if (status < 200 || status >= 300) {
        return sendJson(res, 502, { error: "Could not load redemption history." });
      }
      return sendJson(res, 200, { redemptions: Array.isArray(data) ? data : [] });
    }

    if (resource === "leaderboard") {
      const periodRaw = String(url.searchParams.get("period") || "all").trim().toLowerCase();
      if (!["weekly", "monthly", "all"].includes(periodRaw)) {
        return sendJson(res, 400, { error: "Invalid period. Use weekly, monthly, or all." });
      }
      const rawLimit = Number.parseInt(url.searchParams.get("limit") || "50", 10);
      const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 50;
      const rows = await rpc("community_get_leaderboard", { p_period: periodRaw, p_limit: limit });
      const entries = (Array.isArray(rows) ? rows : []).map((r, i) => ({
        rank: Number(r.rank) || i + 1,
        userId: r.user_id,
        name: r.name || "Member",
        points: Number(r.points) || 0,
      }));
      return sendJson(res, 200, { period: periodRaw, entries });
    }

    if (resource === "me") {
      if (!String(req.headers && req.headers.cookie ? req.headers.cookie : "").includes("rt_session=")) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      const balance = await rpc("community_get_balance", { p_user_id: user.id });
      const { data: tx } = await supabaseRequest(
        `/rest/v1/community_point_transactions?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=50&select=id,event_type,points,reference_id,created_at`
      );
      return sendJson(res, 200, {
        userId: user.id,
        name: user.name || "Member",
        role: user.role || "student",
        balance,
        transactions: Array.isArray(tx) ? tx : [],
      });
    }

    return sendJson(res, 400, { error: "Unknown resource." });
  }
  } catch (err) {
    return sendJson(res, err.status || 502, { error: err.message || "Database service unavailable." });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const originCheck = validateOrigin(req);
  if (!originCheck.ok) {
    return sendJson(res, 403, { error: originCheck.error || "Forbidden origin." });
  }

  const rl = checkRateLimit(req, res, { keyPrefix: "community:write", max: 60, windowMs: 60_000 });
  if (!rl.allowed) {
    return sendJson(res, 429, { error: "Too many requests. Please slow down." });
  }

  if (!String(req.headers && req.headers.cookie ? req.headers.cookie : "").includes("rt_session=")) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  const db = await loadDb();
  const user = getSessionUser(req, db);
  if (!user) {
    return sendJson(res, 401, { error: "Authentication required." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return sendJson(res, 400, { error: "Invalid request body." });
  }

  const action = String(body && body.action ? body.action : "").trim();
  try {
    if (action === "ask") {
      const title = sanitizePlainText(body.title, 180);
      const description = sanitizePlainText(body.description, 4000);
      const category = sanitizePlainText(body.category || "General", 60);
      const tags = Array.isArray(body.tags) ? body.tags.slice(0, 5).map((t) => sanitizePlainText(t, 30)).filter(Boolean) : [];
      const clientRequestId = sanitizePlainText(body.clientRequestId || "", 80);
      if (title.length < 5 || description.length < 10 || clientRequestId.length < 8) {
        return sendJson(res, 400, { error: "Title (min 5), description (min 10), and clientRequestId (min 8) are required." });
      }
      const question = await rpc("community_create_question", {
        p_author_id: user.id,
        p_title: title,
        p_description: description,
        p_category: category,
        p_tags: tags,
        p_client_request_id: clientRequestId,
      });
      return sendJson(res, 201, { question });
    }

    if (action === "answer") {
      const questionId = Number(body.questionId);
      const content = sanitizePlainText(body.content, 4000);
      const clientRequestId = sanitizePlainText(body.clientRequestId || "", 80);
      if (!Number.isInteger(questionId) || questionId <= 0 || content.length < 2 || clientRequestId.length < 8) {
        return sendJson(res, 400, { error: "Valid questionId, answer content, and clientRequestId (min 8) are required." });
      }
      const answer = await rpc("community_create_answer", {
        p_author_id: user.id,
        p_question_id: questionId,
        p_content: content,
        p_client_request_id: clientRequestId,
      });
      return sendJson(res, 201, { answer });
    }

    if (action === "bookmark" || action === "unbookmark") {
      const questionId = Number(body.questionId);
      if (!Number.isInteger(questionId) || questionId <= 0) {
        return sendJson(res, 400, { error: "Valid questionId is required." });
      }
      if (action === "bookmark") {
        const { status: qStatus, data: qData } = await supabaseRequest(
          `/rest/v1/community_questions?id=eq.${questionId}&status=eq.published&select=id`
        );
        if (qStatus !== 200 || !Array.isArray(qData) || !qData[0]) {
          return sendJson(res, 404, { error: "Published question not found." });
        }
        const { status: bStatus } = await supabaseRequest("/rest/v1/community_bookmarks?on_conflict=user_id,question_id", {
          method: "POST",
          headers: { Prefer: "resolution=ignore-duplicates" },
          body: JSON.stringify({ user_id: user.id, question_id: questionId }),
        });
        if (bStatus < 200 || bStatus >= 300) {
          return sendJson(res, 502, { error: "Failed to save bookmark." });
        }
      } else {
        const { status: dStatus } = await supabaseRequest(
          `/rest/v1/community_bookmarks?user_id=eq.${encodeURIComponent(user.id)}&question_id=eq.${questionId}`,
          { method: "DELETE" }
        );
        if (dStatus < 200 || dStatus >= 300) {
          return sendJson(res, 502, { error: "Failed to remove bookmark." });
        }
      }
      return sendJson(res, 200, { ok: true, bookmarked: action === "bookmark" });
    }

    if (action === "vote") {
      const targetType = String(body.targetType || "");
      const targetId = Number(body.targetId);
      const value = Number(body.value);
      const result = await rpc("community_cast_vote", {
        p_user_id: user.id,
        p_target_type: targetType,
        p_target_id: targetId,
        p_value: value,
      });
      return sendJson(res, 200, result);
    }

    if (action === "accept") {
      const questionId = Number(body.questionId);
      const hasAnswerId = Object.prototype.hasOwnProperty.call(body, "answerId") && body.answerId !== undefined;
      const isNull = hasAnswerId && body.answerId === null;
      const parsedAnswerId = !isNull && hasAnswerId && body.answerId !== "" ? Number(body.answerId) : NaN;
      const isValidId = Number.isInteger(parsedAnswerId) && parsedAnswerId > 0;
      if (!Number.isInteger(questionId) || questionId <= 0 || (!isNull && !isValidId)) {
        return sendJson(res, 400, { error: "Valid questionId and either a positive integer answerId or explicit null are required." });
      }
      const result = await rpc("community_accept_answer", {
        p_actor_id: user.id,
        p_question_id: questionId,
        p_answer_id: isNull ? null : parsedAnswerId,
      });
      return sendJson(res, 200, result);
    }

    if (action === "quiz_submit") {
      const quizId = Number(body.quizId);
      if (!Number.isInteger(quizId) || quizId <= 0 || !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) {
        return sendJson(res, 400, { error: "Valid quizId and answers object are required." });
      }
      const cleanAnswers = {};
      for (const [qKey, optVal] of Object.entries(body.answers)) {
        const isNum = typeof optVal === "number" && Number.isInteger(optVal) && optVal > 0;
        const isNumStr = typeof optVal === "string" && /^[1-9]\d*$/.test(optVal);
        if (!/^[1-9]\d*$/.test(qKey) || (!isNum && !isNumStr)) {
          return sendJson(res, 400, { error: "All quiz answers must map positive integer question IDs to positive integer option IDs." });
        }
        cleanAnswers[qKey] = Number(optVal);
      }
      const result = await rpc("community_submit_quiz_attempt", {
        p_user_id: user.id,
        p_quiz_id: quizId,
        p_answers: cleanAnswers,
      });
      return sendJson(res, 200, result);
    }

    if (action === "redeem") {
      const rewardId = Number(body.rewardId);
      if (!Number.isInteger(rewardId) || rewardId <= 0) {
        return sendJson(res, 400, { error: "Invalid rewardId." });
      }
      const clientRequestId = typeof body.clientRequestId === "string" ? body.clientRequestId.trim() : "";
      if (!/^[a-zA-Z0-9_-]{8,128}$/.test(clientRequestId)) {
        return sendJson(res, 400, { error: "Invalid clientRequestId." });
      }
      const result = await rpc("community_redeem_reward", {
        p_user_id: user.id,
        p_reward_id: rewardId,
        p_client_request_id: clientRequestId,
      });
      return sendJson(res, 200, result);
    }

    if (action === "admin_moderate") {
      if (!isAdminUser(user)) {
        return sendJson(res, 403, { error: "Admin permission required." });
      }
      const questionId = Number(body.questionId);
      const nextStatus = String(body.status || "");
      if (!Number.isInteger(questionId) || !["published", "hidden", "closed"].includes(nextStatus)) {
        return sendJson(res, 400, { error: "Invalid moderation parameters." });
      }
      const result = await rpc("community_moderate_question", {
        p_moderator_id: user.id,
        p_question_id: questionId,
        p_new_status: nextStatus,
      });
      return sendJson(res, 200, result);
    }

    return sendJson(res, 400, { error: "Unknown action." });
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message || "Community request failed." });
  }
};
