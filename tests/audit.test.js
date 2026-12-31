const test = require("node:test");
const assert = require("node:assert/strict");
const audit = require("../api/audit");
const fields = {
  name: "Test",
  email: "sample@example.com",
  company: "example.com",
  bottleneck: "Churn",
};
async function send(body) {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(data) {
      return [this.code, data.ok];
    },
  };
  return audit(
    { method: "POST", headers: { "content-type": "application/json" }, body },
    res,
  );
}
test("Audit email is private, validated and acknowledged only on acceptance", async (t) => {
  process.env.RESEND_API_KEY = "test";
  process.env.CONTACT_FROM_EMAIL = "sender@example.org";
  const mail = t.mock.method(global, "fetch", async (_, options) => {
    const msg = JSON.parse(options.body);
    assert.deepEqual(msg.to, ["michael@parralax.dev"]);
    assert.equal(msg.reply_to, fields.email);
    for (const value of Object.values(fields))
      assert.ok(msg.text.includes(value));
    return Response.json({ id: "test" });
  });
  for (const bad of [
    { email: "bad" },
    { name: "A\r\nB" },
    { company: "invalid" },
    { fax: "spam" },
    { bottleneck: "" },
  ])
    assert.deepEqual(await send({ ...fields, ...bad }), [400, false]);
  assert.equal(mail.mock.callCount(), 0);
  assert.deepEqual(await send({ ...fields, to: "other@example.org" }), [
    201,
    true,
  ]);
  mail.mock.mockImplementation(async () => Response.json({}, { status: 403 }));
  assert.deepEqual(await send(fields), [502, false]);
  delete process.env.RESEND_API_KEY;
  assert.deepEqual(await send(fields), [503, false]);
});
