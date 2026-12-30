(function () {
  const parts = window.location.pathname.replace(/\/+$/, "").split("/");
  const code = decodeURIComponent(parts[parts.length - 1] || "").trim();
  const body = document.getElementById("vBody");
  const badge = document.getElementById("vStatus");

  if (!code || code.toLowerCase() === "verify") {
    body.innerHTML = '<div class="error">Certificate not found or invalid.</div>';
    return;
  }

  fetch("/api/certificates?verify=" + encodeURIComponent(code))
    .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
    .then(({ ok, d }) => {
      if (!ok || !d || !d.certificate) {
        body.innerHTML = '<div class="error">Certificate not found or invalid.</div>';
        return;
      }
      const c = d.certificate;
      badge.hidden = false;
      badge.textContent = c.status;
      badge.className = "status " + (c.status === "REVOKED" ? "revoked" : "valid");
      body.innerHTML = `
        <div class="grid">
          <div class="item"><small>Certificate Number</small><strong>${c.certificateNumber}</strong></div>
          <div class="item"><small>Student ID</small><strong>${c.studentCode}</strong></div>
          <div class="item"><small>Student Name</small><strong>${c.studentName}</strong></div>
          <div class="item"><small>Course Name</small><strong>${c.courseName}</strong></div>
          <div class="item"><small>Final Grade</small><strong>${c.finalGrade}</strong></div>
          <div class="item"><small>Issue Date</small><strong>${c.issueDate}</strong></div>
        </div>
      `;
    })
    .catch(() => {
      body.innerHTML = '<div class="error">Certificate not found or invalid.</div>';
    });
})();
