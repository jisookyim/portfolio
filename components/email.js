// Keeps the email address out of the page source, where bots collect it.
// The build writes a scrambled code into data-email; this turns it back into a normal link when the page opens.
// Without JavaScript, links go to the Contact page and the text reads "name at Provider".
document.querySelectorAll("[data-email]").forEach((el) => {
  const address = [...atob(el.dataset.email)].reverse().join("");
  if (el.tagName === "A") el.href = "mailto:" + address;
  if (el.hasAttribute("data-email-text")) el.textContent = address;
});
