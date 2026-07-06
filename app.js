const totalBalls = 90;

const currentNumber = document.querySelector("#currentNumber");
const delayInput = document.querySelector("#delayInput");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const drawButton = document.querySelector("#drawButton");
const resetButton = document.querySelector("#resetButton");
const statusText = document.querySelector("#statusText");
const countdownText = document.querySelector("#countdownText");
const counterText = document.querySelector("#counterText");
const history = document.querySelector("#history");

let bag = [];
let drawn = [];
let timerId = null;
let countdownId = null;
let nextDrawAt = null;
let russianVoice = null;

function updateRussianVoice() {
  if (!("speechSynthesis" in window)) {
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  russianVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith("ru")) ?? null;
}

function refillBag() {
  bag = Array.from({ length: totalBalls }, (_, index) => index + 1);
  drawn = [];
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function getDelayMs() {
  const seconds = Number(delayInput.value);
  return Math.max(1, Math.min(60, Number.isFinite(seconds) ? seconds : 5)) * 1000;
}

function speak(number) {
  if (!("speechSynthesis" in window)) {
    statusText.textContent = "Браузер не поддерживает озвучку";
    return;
  }

  updateRussianVoice();

  window.speechSynthesis.cancel();

  const phrase = new SpeechSynthesisUtterance(`Бочонок номер ${number}`);
  phrase.lang = "ru-RU";
  phrase.voice = russianVoice;
  phrase.rate = 0.9;
  window.speechSynthesis.speak(phrase);

  if (!russianVoice) {
    statusText.textContent = "Русский голос не найден в браузере";
  }
}

function render() {
  currentNumber.textContent = drawn.at(-1) ?? "-";
  counterText.textContent = `${drawn.length} / ${totalBalls}`;
  updateCountdown();
  history.innerHTML = drawn
    .map((number, index) => `<span class="ball${index === drawn.length - 1 ? " latest" : ""}">${number}</span>`)
    .join("");

  const finished = bag.length === 0;
  startButton.disabled = timerId !== null || finished;
  drawButton.disabled = finished;
  pauseButton.disabled = timerId === null;
}

function updateCountdown() {
  if (!nextDrawAt || timerId === null) {
    countdownText.textContent = "Таймер остановлен";
    return;
  }

  const secondsLeft = Math.max(0, Math.ceil((nextDrawAt - Date.now()) / 1000));
  countdownText.textContent = `Следующий через ${secondsLeft} сек.`;
}

function scheduleNextDraw() {
  clearTimeout(timerId);
  clearInterval(countdownId);

  nextDrawAt = Date.now() + getDelayMs();
  timerId = setTimeout(() => {
    drawBall();
    if (timerId !== null && bag.length > 0) {
      scheduleNextDraw();
    }
  }, getDelayMs());
  countdownId = setInterval(updateCountdown, 250);
  updateCountdown();
}

function drawBall() {
  if (bag.length === 0) {
    stopAutoDraw("Все бочонки уже выпали");
    render();
    return;
  }

  const number = bag.pop();
  drawn.push(number);
  statusText.textContent = bag.length === 0 ? "Игра завершена" : "Бочонок достали";
  speak(number);
  render();

  if (bag.length === 0) {
    stopAutoDraw("Игра завершена");
  }
}

function stopAutoDraw(message = "Пауза") {
  if (timerId !== null) {
    clearTimeout(timerId);
    timerId = null;
  }
  clearInterval(countdownId);
  countdownId = null;
  nextDrawAt = null;
  statusText.textContent = message;
  render();
}

function startAutoDraw() {
  if (timerId !== null || bag.length === 0) {
    return;
  }

  drawBall();
  if (bag.length > 0) {
    scheduleNextDraw();
    statusText.textContent = "Игра идет";
    render();
  }
}

function resetGame() {
  stopAutoDraw("Готово к игре");
  window.speechSynthesis?.cancel();
  refillBag();
  shuffle(bag);
  render();
}

startButton.addEventListener("click", startAutoDraw);
pauseButton.addEventListener("click", () => stopAutoDraw());
drawButton.addEventListener("click", () => {
  const wasRunning = timerId !== null;
  drawBall();
  if (wasRunning && bag.length > 0) {
    scheduleNextDraw();
    statusText.textContent = "Игра идет";
  }
});
resetButton.addEventListener("click", resetGame);
delayInput.addEventListener("change", () => {
  delayInput.value = getDelayMs() / 1000;
  if (timerId !== null) {
    stopAutoDraw("Пауза: изменена задержка");
  }
});
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.target === delayInput) {
    return;
  }

  event.preventDefault();

  if (timerId === null) {
    startAutoDraw();
  } else {
    stopAutoDraw();
  }
});

if ("speechSynthesis" in window) {
  updateRussianVoice();
  window.speechSynthesis.addEventListener("voiceschanged", updateRussianVoice);
}

resetGame();
