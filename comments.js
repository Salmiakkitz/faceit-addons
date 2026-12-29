// Visitors' comments. The form on the page sends them to a Google Form, and they come back from its
// Google Sheet, which is published as CSV. Bad words become asterisks. To remove a comment, delete its
// row in the sheet. Nothing of this shows on the page while the addresses are empty.
{
  'use strict';

  const FORM = '';    // https://docs.google.com/forms/d/e/.../formResponse
  const NAME = '';    // the form's field for the name, such as entry.123
  const COMMENT = ''; // and for the comment
  const SHEET = '';   // https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv

  const [MAX_NAME, MAX_COMMENT] = [24, 140];
  const MAX_LISTED = 30;
  const BUBBLES = 3;       // at the same time, fewer on small screens
  const SEND_AFTER = 60000; // until the same visitor can send another one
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

  // ---- Bad words ----

  // More words to cover, in small letters, such as ['noob', 'trash'].
  const MORE_WORDS = [];
  // The usual ones, in English and Finnish, with each letter moved by 13 so they can't be read here:
  // covered anywhere in a word, at its start, and only as a whole word.
  const decode = text => text.replace(/[a-z]/g, letter => String.fromCharCode((letter.charCodeAt(0) - 84) % 26 + 97)).split(' ');
  const INSIDE = decode('shpx avttre avttn snttbg ovgpu nffubyr juber fuvg qvpxurnq pbpxfhpx wrexbss ivggh fnngnan crexryr uhben xhfvcnn zhyxxh arrxrev oylng');
  const STARTS = decode('phag fyhg jnax onfgneq cbea ergneq genaal encvfg ivgh cnfxn xlecn cvyyh ehaxxnev cvqbe cvqne anmv');
  const WHOLE = [...decode('nff nefr snt sntf qvpx qvpxf pbpx pbpxf phz chffl chffvrf gjng nahf cravf encr encrq xvxr xvxrf puvax puvaxf fcvp fcvpf ubzb xlf fhxn plxn shx spx shxvat fgsh uvgyre'), ...MORE_WORDS];
  const FINE = /^(shiitake|shitake|cockpit)/;

  // Letters can be repeated: shiiit is covered too. Two in the list are at least two, so Niger is fine.
  const spell = word => word.replace(/(.)\1*/g, (same, letter) => `${letter}{${same.length},}`);
  const BAD = new RegExp(`${INSIDE.map(spell).join('|')}|^(?:${STARTS.map(spell).join('|')})|^(?:${WHOLE.map(spell).join('|')})$`);

  const LOOKS_LIKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i',
    '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0441': 'c', '\u0440': 'p', '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u043A': 'k' };

  function isBad(word) {
    const small = word.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036F]/g, '');
    if (!/\p{L}/u.test(small)) return false; // numbers, such as a score
    const plain = small.replace(/^[^\p{L}\p{N}@$]+|[^\p{L}\p{N}$]+$/gu, '');
    const read = text => [...text].map(letter => LOOKS_LIKE[letter] ?? letter).join('').replace(/[^\p{L}]/gu, '');
    return [plain.replace(/[^\p{L}]/gu, ''), read(plain), read(plain.replaceAll('1', 'l'))].some(text => BAD.test(text) && !FINE.test(text));
  }

  // Signs around the word stay, such as in "****!".
  const cover = text => text.replace(/[^\s.,!?:;"'()](?:.*[^\s.,!?:;"'()])?/, word => '*'.repeat(word.length));
  const LINK = /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|gg|ru|io|xyz|fi|tv|me|co|link|site|online|shop)\b(?:\/\S*)?/gi;
  const SPELLED = /(?<![\p{L}\p{N}])[\p{L}\p{N}@$!](?:[\s._*-]+[\p{L}\p{N}@$!](?![\p{L}\p{N}])){2,}/gu; // one letter at a time

  const clean = text => text.replace(LINK, '[link]')
    .replace(SPELLED, letters => (isBad(letters.replace(/[\s._*-]/g, '')) ? cover(letters.replace(/\s+/g, '')) : letters))
    .replace(/[^\s/,]+/g, word => (isBad(word) ? cover(word) : word));

  // ---- Showing them ----

  const make = (name, comment) => ({ name: clean(tidy(name, MAX_NAME)) || 'Someone', comment: clean(tidy(comment, MAX_COMMENT)) });

  // Newest first: [{ name, comment }]. The first row has the form's questions, which can be in any column.
  async function readComments() {
    const response = await fetch(SHEET, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`The sheet answered ${response.status}`);
    const [questions, ...rows] = readRows(await response.text());
    const [name, comment] = ['name', 'comment'].map(word => questions.findIndex(question => question.toLowerCase().includes(word)));
    return rows.map(row => make(row[name], row[comment])).filter(one => one.comment).reverse();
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

  let listed = [];
  let sentAt = 0;

  async function send(event) {
    event.preventDefault();
    const { name, comment } = make($('commentName').value, $('commentText').value);
    if (!comment) return;
    if (Date.now() - sentAt < SEND_AFTER) {
      $('commentMessage').textContent = 'You just sent one. Wait a minute before the next.';
      return;
    }
    $('sendComment').disabled = true;
    try {
      // Google doesn't let other sites read its answer, so an error is only known when it can't be reached.
      await fetch(FORM, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [NAME]: name, [COMMENT]: comment }) });
      $('commentForm').reset();
      $('commentMessage').textContent = 'Sent. Others see it in about 5 minutes.';
      sentAt = Date.now();
      listed = [{ name, comment }, ...listed];
      listComments(listed);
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
      listed = [...listed, ...comments];
      listComments(listed);
      playBubbles(comments);
    }).catch(() => {}); // the rest of the page works without them
  }
}
