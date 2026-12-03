"use strict";

const ALPHABET = "AEIOUBDFGHJKLMNPRSTWZ".split("");
const VOWELS = new Set("AEIOU");

// Einfache Wörter (Volksschule, österreichisches Deutsch)
const WORDS = [
  "MAMA","PAPA","OMA","OPA","MAMI","PAPI","SAFT","SOSSE","NASE","HASE","MAUS","HAUS","EIS","EI","SEE","TEE","MEER",
  "MOND","SONNE","SAND","ESEL","EULE","OHR","AUTO","BALL","BUCH","BAUM","BIRNE","BETT","BIENE","DACH","FISCH",
  "FUSS","GANS","HAND","HUND","KATZE","KUH","LAMPE","LEO","LILA","MILCH","MUND","NEBEL","NUSS","ROT","REH","RAD",
  "SOFA","SUPPE","TASSE","TIGER","TISCH","UHR","WALD","WOLKE","ZUG","ZEHN","ZEBRA","TOR","TIER","LIED","NAME",
  "MINI","LOLA","ANNA","ELSA","EMIL","LENA","SARA","TIM","TINA","NINA","MIA","MAX","LISA","ERNA","ROSA",
  "SO","DA","JA","NEIN","IM","IN","AM","AN","ER","ES","SIE","WIR","IHR","DU","ICH","MIR","DIR","SIE","SIND",
  "REIS","ROSE","SEIL","SEIFE","SIEB","WASSER","LAMA","SAMT","SAAL","SALAT","MELONE","BANANE","TOMATE"
];

const REWARDS = [
  ["🦄","Ein Einhorn! Super gelesen!"],["🐸","Quak! Der Frosch ist stolz auf dich!"],
  ["🦖","Roooar! Du bist ein Lese-Dino!"],["🐙","Der Krake gibt dir acht High-Fives!"],
  ["🐧","Der Pinguin tanzt für dich!"],["🦁","Der Löwe brüllt: Bravo!"],
  ["🐼","Der Panda isst Bambus und jubelt!"],["🦊","Der Fuchs ist begeistert!"],
  ["🐵","Ooh-ooh! Der Affe klatscht!"],["🚀","Raketenstart! Du bist spitze!"],
  ["🤖","Beep-Boop! Roboter-Applaus!"],["🍕","Eine Pizza für den Lese-Profi!"],
  ["🐝","Summ summ! Die Biene freut sich!"],["🦆","Die Ente macht Quatsch für dich!"],
  ["👑","Du bist der Lese-König / die Lese-Königin!"]
];

const $ = id => document.getElementById(id);
const selected = new Set();
const done = new Set(JSON.parse(localStorage.getItem("done") || "[]"));
let stars = Number(localStorage.getItem("stars") || 0);
let current = null;
let fantasyWords = [];

function updateStars() { $("stars").textContent = "⭐ " + stars; }
function wordLength() { return Number(document.querySelector('input[name="word-length"]:checked').value); }

function buildLetters() {
  ALPHABET.forEach(l => {
    const b = document.createElement("button");
    b.className = "letter" + (VOWELS.has(l) ? " vowel" : "");
    b.textContent = l;
    b.onclick = () => {
      selected.has(l) ? selected.delete(l) : selected.add(l);
      b.classList.toggle("on");
      refreshFantasyWords();
      renderWords();
    };
    $("letters").appendChild(b);
  });
}

function setLetters(list) {
  selected.clear(); list.forEach(l => selected.add(l));
  document.querySelectorAll(".letter").forEach(b => b.classList.toggle("on", selected.has(b.textContent)));
  refreshFantasyWords();
  renderWords();
}

function refreshFantasyWords() {
  const vowels = [...selected].filter(l => VOWELS.has(l));
  const consonants = [...selected].filter(l => !VOWELS.has(l));
  const syllables = consonants.flatMap(c => vowels.map(v => c + v));
  const words = new Set();
  if (syllables.length) {
    const length = wordLength();
    for (const wordLength of length ? [length] : [4, 6]) {
      const startSize = words.size;
      for (let i = 0; i < 48 && words.size - startSize < 8; i++) {
        let word = "";
        while (word.length + 2 <= wordLength) {
          word += syllables[Math.floor(Math.random() * syllables.length)];
        }
        if (word.length < wordLength) {
          word += consonants[Math.floor(Math.random() * consonants.length)];
        }
        words.add(word);
      }
    }
  }
  fantasyWords = [...words];
}

function generate() {
  const letters = [...selected];
  const vowels = letters.filter(l => VOWELS.has(l));
  const cons = letters.filter(l => !VOWELS.has(l));
  const out = new Set();
  // Silben: Konsonant + Vokal (MA, ME, SI) und Vokal + Konsonant (AM, ES)
  cons.forEach(c => vowels.forEach(v => { out.add(c + v); out.add(v + c); }));
  // Echte Wörter, die nur aus gewählten Buchstaben bestehen (Doppelte erlaubt)
  WORDS.forEach(w => { if ([...w].every(ch => selected.has(ch))) out.add(w); });
  // Doppel-Silben (MAMA, SISI), wenn es passt
  cons.forEach(c => vowels.forEach(v => out.add(c + v + c + v)));
  fantasyWords.forEach(w => out.add(w));
  const length = wordLength();
  return [...out].filter(w => !length || w.length === length)
    .sort((a, b) => a.length - b.length || a.localeCompare(b));
}

function renderWords() {
  const box = $("words"); box.innerHTML = "";
  if (selected.size < 2) { box.innerHTML = '<p class="hint">Wähle zuerst Buchstaben aus (mindestens einen Vokal und einen Konsonanten)!</p>'; return; }
  const words = generate();
  if (!words.length) { box.innerHTML = '<p class="hint">Keine passenden Wörter gefunden. Wähle einen Vokal (rot) und einen Konsonanten oder eine andere Wortlänge!</p>'; return; }
  words.forEach(w => {
    const b = document.createElement("button");
    b.className = "word" + (done.has(w) ? " done" : "");
    b.textContent = w;
    b.onclick = () => openWord(w);
    box.appendChild(b);
  });
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.lang = "de-AT"; u.rate = 0.7;
  speechSynthesis.speak(u);
}

function openWord(w) {
  current = w;
  $("bigword").textContent = w;
  $("bigword").style.setProperty("--word-length", w.length);
  $("status").textContent = "";
  $("dialog").classList.remove("hidden");
}
function closeWord() { $("dialog").classList.add("hidden"); stopMic(); speechSynthesis.cancel?.(); }

// Optionale Spracherkennung (nur in Browsern, die sie unterstützen, z. B. Chrome/Edge)
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function stopMic() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } $("mic").classList.remove("rec"); }
function startMic() {
  if (!SR) { $("status").textContent = "Spracherkennung gibt es hier nicht – bitte laut vorlesen, ein Erwachsener bestätigt."; return; }
  stopMic();
  rec = new SR(); rec.lang = "de-AT"; rec.maxAlternatives = 5;
  $("mic").classList.add("rec"); $("status").textContent = "Ich höre zu …";
  rec.onresult = e => {
    const heard = [...e.results[0]].map(a => a.transcript.toLowerCase().replace(/[^a-zäöüß]/g, ""));
    const target = current.toLowerCase();
    if (heard.some(h => h.includes(target))) { $("status").textContent = "👍 Das habe ich gehört!"; reward(); }
    else $("status").textContent = "Ich habe „" + heard[0] + "“ gehört. Versuch es nochmal!";
  };
  rec.onerror = () => { $("status").textContent = "Das hat nicht geklappt – versuch es nochmal."; stopMic(); };
  rec.onend = () => $("mic").classList.remove("rec");
  rec.start();
}

function confetti() {
  const set = ["🎉","⭐","🎈","✨","🍬","🌈"];
  for (let i = 0; i < 40; i++) {
    const s = document.createElement("span");
    s.className = "confetti"; s.textContent = set[i % set.length];
    s.style.left = Math.random() * 100 + "vw";
    s.style.animationDelay = Math.random() * 1.2 + "s";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 4500);
  }
}

function reward() {
  stopMic();
  if (!done.has(current)) {
    done.add(current); stars++;
    localStorage.setItem("done", JSON.stringify([...done]));
    localStorage.setItem("stars", stars);
    updateStars();
  }
  const [img, text] = REWARDS[Math.floor(Math.random() * REWARDS.length)];
  $("rewardimg").textContent = img; $("rewardtext").textContent = text;
  $("dialog").classList.add("hidden");
  $("reward").classList.remove("hidden");
  confetti(); renderWords();
}

$("listen").onclick = () => speak(current);
$("mic").onclick = startMic;
$("ok").onclick = reward;
$("close").onclick = closeWord;
$("next").onclick = () => $("reward").classList.add("hidden");
$("clear").onclick = () => setLetters([]);
$("preset").onclick = () => setLetters(["M","A","E","S","I"]);
$("refresh").onclick = () => { refreshFantasyWords(); renderWords(); };
$("word-length").onchange = () => { refreshFantasyWords(); renderWords(); };

buildLetters(); updateStars();
