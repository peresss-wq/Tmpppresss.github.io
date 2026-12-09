# Lunaria — A Little Tarot Magic

A whimsical, standalone static tarot experience for fun. Choose one of three intentions and pick one of three cards. The deck is shuffled locally; readings are randomly selected, not predictions, and should not replace professional advice. No personal information is requested, saved, or sent to a server.

Serve the repository root, then open `/tarot/`:

```sh
python3 -m http.server 8000
```

The site uses plain HTML, CSS, and JavaScript, with no build step or third-party runtime requests. Reduced-motion preferences are respected. The witch artwork is AI-generated for this project. Cormorant Garamond, Great Vibes, and Manrope are bundled under the SIL Open Font License; their license texts are in `assets/`.
