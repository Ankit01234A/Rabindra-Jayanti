const pages = Array.from(document.querySelectorAll(".page"));
const tabs = Array.from(document.querySelectorAll(".tab"));
const prevButton = document.getElementById("prevPage");
const nextButton = document.getElementById("nextPage");
let currentPage = 0;
let audioContext;
let musicNodes;
let musicRequested = false;

function showPage(index) {
  currentPage = (index + pages.length) % pages.length;

  pages.forEach((page, pageIndex) => {
    page.classList.toggle("before", pageIndex < currentPage);
    page.classList.toggle("after", pageIndex > currentPage);
    page.classList.toggle("active", pageIndex === currentPage);
  });

  tabs.forEach((tab) => {
    tab.classList.toggle("active", Number(tab.dataset.target) === currentPage);
  });
}

prevButton.addEventListener("click", () => showPage(currentPage - 1));
nextButton.addEventListener("click", () => showPage(currentPage + 1));

tabs.forEach((tab) => {
  tab.addEventListener("click", () => showPage(Number(tab.dataset.target)));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showPage(currentPage - 1);
  if (event.key === "ArrowRight") showPage(currentPage + 1);
  if (event.key === "ArrowUp") showPage(currentPage - 1);
  if (event.key === "ArrowDown") showPage(currentPage + 1);
});

function startAmbientMusic() {
  if (audioContext) return;
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const master = audioContext.createGain();
  master.gain.value = 0.22;
  master.connect(audioContext.destination);

  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1050;
  filter.Q.value = 0.55;
  filter.connect(master);

  const frequencies = [130.81, 196, 261.63, 329.63, 392];
  const oscillators = frequencies.map((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = index === 0 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? 0.72 : 0.25;
    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();
    return oscillator;
  });

  const melodyGain = audioContext.createGain();
  melodyGain.gain.value = 0;
  melodyGain.connect(filter);
  const melody = audioContext.createOscillator();
  melody.type = "sine";
  melody.frequency.value = 523.25;
  melody.connect(melodyGain);
  melody.start();

  const notes = [392, 440, 392, 329.63, 392, 523.25, 493.88, 392];
  let noteIndex = 0;
  const melodyTimer = window.setInterval(() => {
    if (!audioContext) return;
    const now = audioContext.currentTime;
    melody.frequency.setTargetAtTime(notes[noteIndex % notes.length], now, 0.04);
    melodyGain.gain.cancelScheduledValues(now);
    melodyGain.gain.setValueAtTime(0, now);
    melodyGain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    melodyGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    noteIndex += 1;
  }, 2200);

  const pulse = audioContext.createOscillator();
  const pulseGain = audioContext.createGain();
  pulse.type = "sine";
  pulse.frequency.value = 0.08;
  pulseGain.gain.value = 0.045;
  pulse.connect(pulseGain);
  pulseGain.connect(master.gain);
  pulse.start();

  musicNodes = { master, oscillators, pulse, melody, melodyTimer };
}

function stopAmbientMusic() {
  if (!audioContext || !musicNodes) return;
  musicNodes.master.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
  window.setTimeout(() => {
    musicNodes.oscillators.forEach((oscillator) => oscillator.stop());
    musicNodes.pulse.stop();
    musicNodes.melody.stop();
    window.clearInterval(musicNodes.melodyTimer);
    audioContext.close();
    audioContext = undefined;
    musicNodes = undefined;
  }, 180);
}

function requestAmbientMusic() {
  if (musicRequested) return;
  musicRequested = true;
  try {
    startAmbientMusic();
  } catch (error) {
    musicRequested = false;
  }
}

document.addEventListener("pointerdown", requestAmbientMusic, { once: true });
document.addEventListener("keydown", requestAmbientMusic, { once: true });

showPage(0);
