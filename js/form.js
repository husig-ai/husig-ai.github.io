// Contact form: posts one row (name, email, message) to the contact table with fetch.
// No third-party library. Extra answers and source tags are folded into the message.
(function () {
  var cfg = window.HUSIG_FORM;
  var form = document.getElementById("contact-form");
  if (!cfg || !form) return;
  var status = document.getElementById("form-message");
  var msgLabel = form.querySelector('label[for="contact-message"]');

  // Topic: chosen at the top of the form; preselected by the page or by ?topic= (call, annotation, build, embedded).
  var TOPICS = ["call", "annotation", "build", "embedded"];
  var topic = form.getAttribute("data-topic") || "call";
  try {
    var t = new URLSearchParams(location.search).get("topic");
    if (TOPICS.indexOf(t) !== -1) topic = t;
  } catch (e) {}
  function setTopic(t) {
    topic = t;
    form.setAttribute("data-topic", topic);
    form.querySelectorAll(".form-group").forEach(function (g) { g.hidden = g.getAttribute("data-for") !== topic; });
    if (msgLabel) msgLabel.textContent = msgLabel.getAttribute("data-label-" + topic) || msgLabel.textContent;
    var r = form.querySelector('input[name="topic"][value="' + topic + '"]'); if (r) r.checked = true;
  }
  setTopic(topic);
  form.querySelectorAll('input[name="topic"]').forEach(function (r) {
    r.addEventListener("change", function () { setTopic(r.value); if (window.husigTrack) window.husigTrack("topic_chosen", { topic: r.value }); });
  });

  function say(text, ok) {
    status.textContent = text;
    status.classList.toggle("is-error", !ok);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var message = form.elements.message.value.trim();
    if (!name || !email || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      say("Please add your name, a work email and a sentence about the problem.", false);
      return;
    }
    // Honeypot: a filled hidden field means a bot. Pretend it worked.
    if (form.elements.website.value) { location.href = cfg.thanks; return; }
    // Gentle client-side limit: one message a minute from this browser.
    try {
      var last = Number(localStorage.getItem("husig-form-last") || 0);
      if (Date.now() - last < 60000) { say("Thanks, we have your message. Please wait a minute before sending another.", false); return; }
    } catch (e2) {}

    var extra = ["Topic: " + topic];
    form.querySelectorAll('.form-group:not([hidden]) [name]').forEach(function (f) {
      if (f.value.trim()) extra.push(f.name + ": " + f.value.trim());
    });
    var src = window.husigSource ? window.husigSource() : null;
    if (src) extra.push("Source: " + src);
    extra.push("Page: " + location.pathname);

    var btn = form.querySelector('button[type="submit"]');
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Sending";
    say("", true);

    fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/" + cfg.table, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.key,
        "Authorization": "Bearer " + cfg.key,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify([{ name: name, email: email, message: message + "\n\n" + extra.join("\n") }])
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      try { localStorage.setItem("husig-form-last", String(Date.now())); } catch (e3) {}
      if (window.husigTrack) window.husigTrack("form_sent", { topic: topic });
      location.href = cfg.thanks + "?topic=" + topic;
    }).catch(function () {
      say("That did not send. Please try again, or email us directly.", false);
      btn.disabled = false;
      btn.textContent = label;
    });
  });
})();

// Newsletter signup on the blog: one row in the same table, marked as a signup.
(function () {
  var cfg = window.HUSIG_FORM;
  var f = document.getElementById("newsletter-form");
  if (!cfg || !f) return;
  var out = document.getElementById("nl-message");
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = f.elements.email.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { out.textContent = "Please enter a valid email."; out.classList.add("is-error"); return; }
    if (f.elements.website.value) { out.textContent = "Thanks. You are on the list."; return; }
    var btn = f.querySelector("button"); btn.disabled = true;
    fetch(cfg.url.replace(/\/$/, "") + "/rest/v1/" + cfg.table, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": cfg.key, "Authorization": "Bearer " + cfg.key, "Prefer": "return=minimal" },
      body: JSON.stringify([{ name: "Newsletter", email: email, message: "Newsletter signup\nPage: " + location.pathname + (window.husigSource && window.husigSource() ? "\nSource: " + window.husigSource() : "") }])
    }).then(function (r) {
      if (!r.ok) throw new Error();
      out.classList.remove("is-error"); out.textContent = "Thanks. You are on the list."; f.reset();
      if (window.husigTrack) window.husigTrack("newsletter_signup", {});
    }).catch(function () {
      out.classList.add("is-error"); out.textContent = "That did not send. Please try again.";
    }).finally(function () { btn.disabled = false; });
  });
})();
