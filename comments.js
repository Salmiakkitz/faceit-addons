// Visitors' comments. The form on the page sends them to a Google Form, and the ones the owner has
// approved come from a Google Sheet that is published as CSV: a name and a comment in each row.
// Nothing of this shows on the page while the addresses are empty.
{
  'use strict';

  const FORM = '';    // https://docs.google.com/forms/d/e/.../formResponse
  const NAME = '';    // the form's field for the name, such as entry.123
  const COMMENT = ''; // and for the comment
  const SHEET = '';   // https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv

  const [MAX_NAME, MAX_COMMENT] = [24, 140];
  const MAX_LISTED = 30;
  const BUBBLES = 3;       // at the same time, fewer on small screens
  const TYPING = 1100;     // how long a bubble shows only dots, in milliseconds
  const NEXT_AFTER = 3500; // until another bubble changes

  const $ = id => document.getElementById(id);
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = time => new Promise(resolve => setTimeout(resolve, time));
  const element = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });

  // The rows of a CSV file. Cells can be in quotes, with commas, new lines and doubled quotes in them.
  function readRows(text) {
    const rows = [[]];
    for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
      rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain);
      if (end !== ',') rows.push([]);
    }
    return rows;
  }

  const tidy = (text, length) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, length);

  // Newest first: [{ name, comment }].
  async function readComments() {
    const response = await fetch(SHEET, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`The sheet answered ${response.status}`);
    return readRows(await response.text())
      .map(([name, comment]) => ({ name: tidy(name, MAX_NAME) || 'Someone', comment: tidy(comment, MAX_COMMENT) }))
      .filter(({ comment }) => comment).reverse();
  }

  // Three dots first, as if someone is typing, then the comment.
  async function fill(bubble, { name, comment }) {
    bubble.classList.remove('shown');
    if (!isStill) await wait(350); // it fades out
    bubble.replaceChildren(element('i', '', ''), element('i', '', ''), element('i', '', ''));
    bubble.classList.add('typing', 'shown');
    if (!isStill) await wait(TYPING);
    bubble.replaceChildren(element('span', '', comment), element('b', '', name));
    bubble.classList.remove('typing');
  }

  async function playBubbles(comments) {
    const area = $('bubbles');
    const bubbles = comments.slice(0, BUBBLES).map(() => area.appendChild(element('div', 'bubble', '')));
    area.hidden = false;
    for (const [i, bubble] of bubbles.entries()) await fill(bubble, comments[i]);
    if (isStill || comments.length <= bubbles.length) return;
    for (let next = bubbles.length; ; next++) {
      await wait(NEXT_AFTER);
      // Not while someone is reading, or when nobody can see it.
      while (document.hidden || area.matches(':hover') || scrollY > innerHeight) await wait(500);
      await fill(bubbles[next % bubbles.length], comments[next % comments.length]);
    }
  }

  function listComments(comments) {
    $('commentList').replaceChildren(...comments.slice(0, MAX_LISTED).map(({ name, comment }) => {
      const item = document.createElement('li');
      item.append(element('span', '', comment), element('b', '', name));
      return item;
    }));
  }

  async function send(event) {
    event.preventDefault();
    const [name, comment] = [tidy($('commentName').value, MAX_NAME), tidy($('commentText').value, MAX_COMMENT)];
    if (!comment) return;
    $('sendComment').disabled = true;
    try {
      // Google doesn't let other sites read its answer, so an error is only known when it can't be reached.
      await fetch(FORM, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [NAME]: name, [COMMENT]: comment }) });
      $('commentForm').reset();
      $('commentMessage').textContent = 'Sent. It shows up here once I have approved it.';
    } catch {
      $('commentMessage').textContent = "It couldn't be sent. Check your connection and try again.";
    }
    $('sendComment').disabled = false;
  }

  if (FORM && SHEET) {
    for (const part of document.querySelectorAll('[data-comments]')) part.hidden = false;
    $('commentName').maxLength = MAX_NAME;
    $('commentText').maxLength = MAX_COMMENT;
    $('commentForm').addEventListener('submit', send);
    readComments().then(comments => {
      if (!comments.length) return;
      listComments(comments);
      playBubbles(comments);
    }).catch(() => {}); // the rest of the page works without them
  }
}
