// Vercel function. Only the server chooses the sender and recipient.
const recipient = "michael@parralax.dev";
const limits = { name: 100, email: 254, company: 300, bottleneck: 1500 };

module.exports = async function audit(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
    return res.status(415).json({ ok: false });
  }
  const body = req.body;
  if (
    !body ||
    body.fax ||
    Object.entries(limits).some(
      ([key, limit]) =>
        typeof body[key] !== "string" ||
        !body[key].trim() ||
        body[key].length > limit,
    )
  ) {
    return res.status(400).json({ ok: false });
  }
  // Keep this destructuring in sync with the key order in limits.
  const [name, email, company, bottleneck] = Object.keys(limits).map((key) =>
    body[key].trim(),
  );
  if (
    /[\x00-\x1f\x7f]/.test(name + email + company) ||
    !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(email) ||
    !/^((https?):\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(company)
  ) {
    return res.status(400).json({ ok: false });
  }

  const { RESEND_API_KEY, CONTACT_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL) {
    console.error(
      "Audit delivery requires RESEND_API_KEY and CONTACT_FROM_EMAIL",
    );
    return res.status(503).json({ ok: false });
  }
  const text = [
    "New Parralax 15-minute data audit request",
    "Name: " + name,
    "Work email: " + email,
    "Company URL: " + company,
    "Biggest data bottleneck:",
    bottleneck,
  ].join("\n");
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8500),
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: [recipient],
        reply_to: email,
        subject: "Parralax audit request — " + name,
        text,
      }),
    });
    // A successful status alone does not confirm a message was queued.
    const receipt = await result.json();
    if (result.ok && receipt?.id) return res.status(201).json({ ok: true });
    console.error("Audit delivery rejected", result.status);
  } catch {
    console.error("Audit delivery unavailable");
  }
  return res.status(502).json({ ok: false });
};
