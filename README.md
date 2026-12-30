# Berition Bench

A static front page for Berition Bench, a planned service for testing software on real PCs. It uses plain HTML, CSS and JavaScript, with no build step.

## Preview locally

Run the following from the repository directory:

    python3 -m http.server 8000

Then open http://localhost:8000 in your browser. You can also open index.html directly.

## Configuration

FORM_ACTION and CONTACT_EMAIL are at the top of script.js.

- FORM_ACTION is the endpoint that receives the sign-up form as a plain HTML POST. If it is empty, submitting the form shows a mock message and sends nothing.
- CONTACT_EMAIL is the contact address shown on privacy.html.

The page loads no analytics scripts. The form service only receives the form's POST when someone submits it. A hidden honeypot field helps block automated spam.
