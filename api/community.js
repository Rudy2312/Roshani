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

function isDevSeedRecord(row) {
  const title = String((row && row.title) || "");
  const desc = String((row && row.description) || "");
  return title.includes("DEV-SEED-2026-STEP5") || title.includes("[DEV TEST]") || desc.includes("DEV-SEED-2026-STEP5");
}

    if (resource === "quizzes") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_quizzes?is_active=eq.true&order=id.asc&select=id,title,category,difficulty,community_quiz_questions(id,prompt,sort_order,community_quiz_options(id,label))"
      );
      if (status !== 200 || !Array.isArray(data)) {
        return sendJson(res, 502, { error: "Failed to load quizzes." });
      }
      const quizzes = data
        .filter((q) => !isDevSeedRecord(q))
        .map((q) => ({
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
      const rewards = (Array.isArray(data) ? data : []).filter((r) => !isDevSeedRecord(r));
      return sendJson(res, 200, { rewards });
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

    if (resource === "faqs") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      const isAdmin = isAdminUser(user);
      const filter = isAdmin ? "" : "is_published=eq.true&";
      const { status, data } = await supabaseRequest(
        `/rest/v1/community_faqs?${filter}order=is_featured.desc,sort_order.asc,id.asc&select=id,category,question,answer,is_official,is_published,is_featured,sort_order,related_question,helpful_count,not_helpful_count,source_question_id,created_at,updated_at`
      );
      return sendJson(res, status === 200 ? 200 : 200, { faqs: Array.isArray(data) ? data : [] });
    }

    if (resource === "stats") {
      const [qRes, aRes, txRes] = await Promise.all([
        supabaseRequest("/rest/v1/community_questions?status=eq.published&select=id,accepted_answer_id"),
        supabaseRequest("/rest/v1/community_answers?select=id"),
        supabaseRequest("/rest/v1/community_point_transactions?select=user_id"),
      ]);
      const qs = Array.isArray(qRes.data) ? qRes.data : [];
      const ans = Array.isArray(aRes.data) ? aRes.data : [];
      const txs = Array.isArray(txRes.data) ? txRes.data : [];
      const activeMembers = new Set(txs.map((t) => t.user_id).filter(Boolean)).size;
      const solvedDiscussions = qs.filter((q) => q.accepted_answer_id != null).length;
      return sendJson(res, 200, {
        totalDiscussions: qs.length,
        totalAnswers: ans.length,
        solvedDiscussions,
        activeMembers,
      });
    }

    if (resource === "leaderboard") {
      const db = await loadDb();
      const { data: txs } = await supabaseRequest(
        "/rest/v1/community_point_transactions?select=user_id,points,event_type"
      );
      const totals = new Map();
      for (const row of Array.isArray(txs) ? txs : []) {
        if (!row.user_id) continue;
        const cur = totals.get(row.user_id) || { points: 0, accepted: 0, quizzes: 0 };
        cur.points += Number(row.points || 0);
        if (row.event_type === "accepted_answer") cur.accepted += 1;
        if (row.event_type === "quiz_complete") cur.quizzes += 1;
        totals.set(row.user_id, cur);
      }
      const userMap = new Map((db.users || []).map((u) => [u.id, u]));
      const leaderboard = Array.from(totals.entries())
        .map(([userId, stats]) => {
          const u = userMap.get(userId);
          return {
            userId,
            name: (u && u.name) || "Community Member",
            points: stats.points,
            acceptedAnswers: stats.accepted,
            quizzesCompleted: stats.quizzes,
          };
        })
        .sort((a, b) => b.points - a.points)
        .slice(0, 25)
        .map((entry, idx) => ({ rank: idx + 1, ...entry }));
      return sendJson(res, 200, { leaderboard });
    }

    if (resource === "settings") {
      const { data } = await supabaseRequest("/rest/v1/community_settings?id=eq.default&select=*");
      const row = Array.isArray(data) && data[0] ? data[0] : null;
      return sendJson(res, 200, { settings: row });
    }

    if (resource === "reports") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!isAdminUser(user)) return sendJson(res, 403, { error: "Admin permission required." });
      const { data } = await supabaseRequest("/rest/v1/community_reports?order=created_at.desc&limit=100&select=*");
      return sendJson(res, 200, { reports: Array.isArray(data) ? data : [] });
    }

    if (resource === "redemptions") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      const filter = isAdminUser(user) ? "" : `user_id=eq.${encodeURIComponent(user.id)}&`;
      const { data } = await supabaseRequest(
        `/rest/v1/community_reward_redemptions?${filter}order=created_at.desc&limit=100&select=*`
      );
      return sendJson(res, 200, { redemptions: Array.isArray(data) ? data : [] });
    }

    return sendJson(res, 400, { error: "Unknown resource." });
  }
  } catch (err) {
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable." });
    return sendJson(res, err.status || 502, { error: err.message || "Database service unavailable." });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const originCheck = validateOrigin(req);
  if (!originCheck.ok) {
    return sendJson(res, 403, { error: originCheck.error || "Forbidden origin." });
  }

  const rl = await checkRateLimit(req, res, "community:write", { max: 60, windowMs: 60_000 });
  if (rl.unavailable) return sendJson(res, 503, { error: "Request limits are temporarily unavailable. Please try again." }, req);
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

    if (action === "report") {
      const targetType = sanitizePlainText(body.targetType || "question", 20);
      const targetId = Number(body.targetId);
      const reason = sanitizePlainText(body.reason || "", 400);
      if (!Number.isInteger(targetId) || targetId <= 0 || reason.length < 3) {
        return sendJson(res, 400, { error: "Valid targetId and reason (min 3 chars) are required." });
      }
      const { status } = await supabaseRequest("/rest/v1/community_reports", {
        method: "POST",
        body: JSON.stringify({ target_type: targetType, target_id: targetId, reporter_id: user.id, reason, status: "open" }),
      });
      if (status < 200 || status >= 300) return sendJson(res, 502, { error: "Failed to submit report." });
      return sendJson(res, 201, { ok: true });
    }

    if (action === "faq_feedback") {
      const faqId = Number(body.faqId);
      const helpful = Boolean(body.helpful);
      if (!Number.isInteger(faqId) || faqId <= 0) return sendJson(res, 400, { error: "Valid faqId is required." });
      const { data: rows } = await supabaseRequest(`/rest/v1/community_faqs?id=eq.${faqId}&select=id,helpful_count,not_helpful_count`);
      const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
      if (!row) return sendJson(res, 404, { error: "FAQ not found." });
      const patch = helpful
        ? { helpful_count: Number(row.helpful_count || 0) + 1 }
        : { not_helpful_count: Number(row.not_helpful_count || 0) + 1 };
      await supabaseRequest(`/rest/v1/community_faqs?id=eq.${faqId}`, { method: "PATCH", body: JSON.stringify(patch) });
      return sendJson(res, 200, { ok: true, ...patch });
    }

    if (action === "admin_faq_save") {
      if (!isAdminUser(user)) return sendJson(res, 403, { error: "Admin permission required." });
      const faqId = body.id ? Number(body.id) : null;
      const payload = {
        category: sanitizePlainText(body.category || "General", 60),
        question: sanitizePlainText(body.question || "", 300),
        answer: sanitizePlainText(body.answer || "", 4000),
        is_official: body.isOfficial !== false,
        is_published: body.isPublished !== false,
        is_featured: Boolean(body.isFeatured),
        related_question: sanitizePlainText(body.relatedQuestion || "", 300),
        updated_at: new Date().toISOString(),
      };
      if (payload.question.length < 5 || payload.answer.length < 5) {
        return sendJson(res, 400, { error: "Question and answer are required." });
      }
      if (faqId) {
        await supabaseRequest(`/rest/v1/community_faqs?id=eq.${faqId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await supabaseRequest("/rest/v1/community_faqs", { method: "POST", body: JSON.stringify(payload) });
      }
      return sendJson(res, 200, { ok: true });
    }

    if (action === "admin_faq_delete") {
      if (!isAdminUser(user)) return sendJson(res, 403, { error: "Admin permission required." });
      const faqId = Number(body.id);
      if (!Number.isInteger(faqId) || faqId <= 0) return sendJson(res, 400, { error: "Valid FAQ id required." });
      await supabaseRequest(`/rest/v1/community_faqs?id=eq.${faqId}`, { method: "DELETE" });
      return sendJson(res, 200, { ok: true });
    }

    if (action === "admin_redemption_update") {
      if (!isAdminUser(user)) return sendJson(res, 403, { error: "Admin permission required." });
      const redemptionId = Number(body.id);
      const nextStatus = sanitizePlainText(body.status || "", 30);
      if (!Number.isInteger(redemptionId) || !["Pending", "Approved", "Processing", "Shipped", "Delivered", "Rejected"].includes(nextStatus)) {
        return sendJson(res, 400, { error: "Invalid redemption update." });
      }
      await supabaseRequest(`/rest/v1/community_reward_redemptions?id=eq.${redemptionId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, updated_at: new Date().toISOString() }),
      });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 400, { error: "Unknown action." });
  } catch (err) {
    if (err.status === 503) return sendJson(res, 503, { error: "Service temporarily unavailable." });
    return sendJson(res, err.status || 400, { error: err.message || "Community request failed." });
  }
};
