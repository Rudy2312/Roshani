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
}

async function rpc(name, params) {
  const { status, data } = await supabaseRequest(`/rest/v1/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(params || {}),
  });
  if (status < 200 || status >= 300) {
    const msg = (data && (data.message || data.error)) || `RPC ${name} failed`;
    const err = new Error(msg);
    err.status = status >= 400 && status < 500 ? status : 400;
    throw err;
  }
  return data;
}

module.exports = async function handler(req, res) {
  if (!isSupabaseConfigured()) {
    return sendJson(res, 503, { error: "Community backend requires Supabase configuration." });
  }

  if (req.method === "GET") {
    const url = new URL(req.url, "http://localhost");
    const resource = url.searchParams.get("resource") || "questions";

    if (resource === "questions") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_questions?status=eq.published&order=created_at.desc&select=id,author_id,title,description,category,tags,status,accepted_answer_id,created_at,updated_at"
      );
      return sendJson(res, status === 200 ? 200 : 500, { questions: Array.isArray(data) ? data : [] });
    }

    if (resource === "quizzes") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_quizzes?is_active=eq.true&order=id.asc&select=id,title,category,difficulty,community_quiz_questions(id,prompt,sort_order,community_quiz_options(id,label))"
      );
      return sendJson(res, status === 200 ? 200 : 500, { quizzes: Array.isArray(data) ? data : [] });
    }

    if (resource === "rewards") {
      const { status, data } = await supabaseRequest(
        "/rest/v1/community_rewards?is_active=eq.true&order=point_cost.asc&select=id,title,description,point_cost,stock"
      );
      return sendJson(res, status === 200 ? 200 : 500, { rewards: Array.isArray(data) ? data : [] });
    }

    if (resource === "me") {
      const db = await loadDb();
      const user = getSessionUser(req, db);
      if (!user) return sendJson(res, 401, { error: "Authentication required." });
      const balance = await rpc("community_get_balance", { p_user_id: user.id });
      const { data: tx } = await supabaseRequest(
        `/rest/v1/community_point_transactions?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=50&select=id,event_type,points,reference_id,created_at`
      );
      return sendJson(res, 200, { userId: user.id, balance, transactions: Array.isArray(tx) ? tx : [] });
    }

    return sendJson(res, 400, { error: "Unknown resource." });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const originCheck = validateOrigin(req);
  if (!originCheck.ok) {
    return sendJson(res, 403, { error: originCheck.error || "Forbidden origin." });
  }

  const rl = checkRateLimit(req, "community:write", 60, 60_000);
  if (!rl.allowed) {
    return sendJson(res, 429, { error: "Too many requests. Please slow down." });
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
      if (title.length < 5 || description.length < 10) {
        return sendJson(res, 400, { error: "Title (min 5) and description (min 10) are required." });
      }
      const { status, data } = await supabaseRequest("/rest/v1/community_questions", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ author_id: user.id, title, description, category, tags }),
      });
      if (status < 200 || status >= 300 || !Array.isArray(data) || !data[0]) {
        return sendJson(res, 500, { error: "Failed to create question." });
      }
      await supabaseRequest("/rest/v1/community_point_transactions", {
        method: "POST",
        body: JSON.stringify({ user_id: user.id, event_type: "ask_question", points: 10, reference_id: `question:${data[0].id}` }),
      });
      return sendJson(res, 201, { question: data[0] });
    }

    if (action === "answer") {
      const questionId = Number(body.questionId);
      const content = sanitizePlainText(body.content, 4000);
      if (!Number.isInteger(questionId) || questionId <= 0 || content.length < 2) {
        return sendJson(res, 400, { error: "Valid questionId and answer content are required." });
      }
      const { status, data } = await supabaseRequest("/rest/v1/community_answers", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ question_id: questionId, author_id: user.id, content }),
      });
      if (status < 200 || status >= 300 || !Array.isArray(data) || !data[0]) {
        return sendJson(res, 500, { error: "Failed to post answer." });
      }
      await supabaseRequest("/rest/v1/community_point_transactions", {
        method: "POST",
        body: JSON.stringify({ user_id: user.id, event_type: "post_answer", points: 5, reference_id: `answer:${data[0].id}` }),
      });
      return sendJson(res, 201, { answer: data[0] });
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
      const answerId = Number(body.answerId);
      const result = await rpc("community_accept_answer", {
        p_actor_id: user.id,
        p_question_id: questionId,
        p_answer_id: answerId,
      });
      return sendJson(res, 200, result);
    }

    if (action === "quiz_submit") {
      const quizId = Number(body.quizId);
      const answers = body.answers && typeof body.answers === "object" && !Array.isArray(body.answers) ? body.answers : {};
      const result = await rpc("community_submit_quiz_attempt", {
        p_user_id: user.id,
        p_quiz_id: quizId,
        p_answers: answers,
      });
      return sendJson(res, 200, result);
    }

    if (action === "redeem") {
      const rewardId = Number(body.rewardId);
      const result = await rpc("community_redeem_reward", {
        p_user_id: user.id,
        p_reward_id: rewardId,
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
      await supabaseRequest(`/rest/v1/community_questions?id=eq.${questionId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, updated_at: new Date().toISOString() }),
      });
      return sendJson(res, 200, { ok: true, questionId, status: nextStatus });
    }

    return sendJson(res, 400, { error: "Unknown action." });
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message || "Community request failed." });
  }
};
