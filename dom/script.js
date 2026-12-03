const arena = document.getElementById('arena');
const button = document.getElementById('targetButton');
const buttonText = document.getElementById('buttonText');
const taunt = document.getElementById('taunt');
const triesEl = document.getElementById('tries');
const escapesEl = document.getElementById('escapes');
const timerEl = document.getElementById('timer');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const winCard = document.getElementById('winCard');
const winDetails = document.getElementById('winDetails');
const defenseStatus = document.getElementById('defenseStatus');
const orbitalButton = document.getElementById('orbitalButton');
const orbitalCharge = document.getElementById('orbitalCharge');
const menuView = document.getElementById('menuView');
const gameView = document.getElementById('gameView');

let tries = 0;
let escapes = 0;
let startTime = Date.now();
let timerId;
let won = false;
let tauntTimer;
let lastTouch = 0;
let defenseStage = 0;
let shieldActive = false;

const taunts = [
  'Sword! Stay away! ⚔️', 'Blocked by my shield! 🛡️', 'Too slow! 😜',
  'Catch me if you can!', 'Hehe nope!', 'So close!', 'Copy me and cry!'
];

function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function updateTimer() {
  if (!won) timerEl.textContent = formatTime(Date.now() - startTime);
}

function showTaunt(text) {
  taunt.textContent = text;
  taunt.classList.add('show');
  clearTimeout(tauntTimer);
  tauntTimer = setTimeout(() => taunt.classList.remove('show'), 850);
}

function markDefense(id, name) {
  document.getElementById(id).classList.add('used');
  defenseStatus.textContent = `${name} used`;
}

function randomPosition(target) {
  const rect = arena.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const padding = 24;
  const minY = 82;
  const maxX = Math.max(padding, rect.width - targetRect.width - padding);
  const maxY = Math.max(minY, rect.height - targetRect.height - padding);
  const x = padding + Math.random() * (maxX - padding);
  const y = minY + Math.random() * (maxY - minY);

  target.style.left = `${x + targetRect.width / 2}px`;
  target.style.top = `${y + targetRect.height / 2}px`;
  target.style.transform = `translate(-50%, -50%) rotate(${Math.random() * 14 - 7}deg)`;
}

function allTargets() {
  return [button, ...document.querySelectorAll('.target-button.clone')];
}

function moveAll(clientX, clientY) {
  if (won) return;

  allTargets().forEach((target, index) => {
    randomPosition(target);
    if (index > 0) target.textContent = buttonText.textContent;
  });

  escapes++;
  escapesEl.textContent = escapes;
  showTaunt(taunts[Math.floor(Math.random() * taunts.length)]);
}

function activateNextDefense() {
  if (won || defenseStage >= 3) return;

  if (defenseStage === 0) {
    defenseStage = 1;
    markDefense('swordDefense', 'Sword');
    button.classList.add('sworded');
    buttonText.textContent = 'CHOP CHOP!';
    showTaunt('SWORD! Stay away! ⚔️');
    defenseStatus.textContent = 'Shield ready';
  } else if (defenseStage === 1) {
    defenseStage = 2;
    shieldActive = true;
    markDefense('shieldDefense', 'Shield');
    button.classList.remove('sworded');
    button.classList.add('shielded');
    buttonText.textContent = 'BLOCKED!';
    showTaunt('Shield up! You need to plan your click. 🛡️');
    defenseStatus.textContent = 'Copy ready';
  } else {
    defenseStage = 3;
    shieldActive = false;
    markDefense('copyDefense', 'Copy');
    button.classList.remove('shielded');
    buttonText.textContent = 'FIND ME';
    createCopies();
    orbitalButton.disabled = false;
    orbitalButton.classList.add('ready');
    orbitalCharge.textContent = 'READY';
    showTaunt('COPY+PASTE! Find the real button! 📋');
    defenseStatus.textContent = 'Real button hidden';
  }

  const progress = Math.floor((defenseStage / 3) * 100);
  progressFill.style.width = `${progress}%`;
  progressText.textContent = `${progress}%`;
}

function createCopies() {
  document.querySelectorAll('.target-button.clone').forEach(copy => copy.remove());

  for (let i = 0; i < 5; i++) {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'target-button clone';
    copy.textContent = 'FIND ME';
    copy.dataset.copy = 'true';
    bindTarget(copy);
    arena.appendChild(copy);
  }

  allTargets().forEach(target => randomPosition(target));
}

function bindTarget(target) {
  target.addEventListener('mouseenter', () => {
    if (won) return;
    const now = Date.now();

    // Touching by hovering activates defenses once, but never wins the game.
    if (defenseStage < 3 && now - lastTouch > 650) {
      lastTouch = now;
      activateNextDefense();
      moveAll();
      return;
    }

    if (defenseStage === 3 && now - lastTouch > 250) {
      lastTouch = now;
      moveAll();
      showTaunt('Every copy moved together!');
    }
  });

  target.addEventListener('click', event => {
    event.stopPropagation();
    if (won) return;

    tries++;
    triesEl.textContent = tries;

    if (target.dataset.copy === 'true') {
      showTaunt('That was a copy! Find the real one.');
      moveAll();
      return;
    }

    if (defenseStage === 3) {
      win();
      return;
    }

    if (shieldActive) {
      shieldActive = false;
      button.classList.remove('shielded');
      buttonText.textContent = 'SHIELD BLOCKED IT';
      showTaunt('Shield block! Try again. 🛡️');
    } else {
      activateNextDefense();
      buttonText.textContent = 'MISS!';
      showTaunt('Nope — the button moved!');
    }

    moveAll();
  });
}

orbitalButton.addEventListener('click', () => {
  if (won || defenseStage !== 3 || orbitalButton.disabled) return;

  orbitalButton.disabled = true;
  orbitalButton.classList.remove('ready');
  orbitalButton.classList.add('used');
  orbitalCharge.textContent = 'USED';

  document.querySelectorAll('.target-button.clone').forEach(copy => copy.remove());

  const buttonRect = button.getBoundingClientRect();
  const arenaRect = arena.getBoundingClientRect();
  const centerX = buttonRect.left - arenaRect.left + buttonRect.width / 2;
  const centerY = buttonRect.top - arenaRect.top + buttonRect.height / 2;

  const beam = document.createElement('div');
  beam.className = 'orbital-beam';
  beam.style.left = `${centerX}px`;
  arena.appendChild(beam);

  const ring = document.createElement('div');
  ring.className = 'blast-ring';
  ring.style.left = `${centerX}px`;
  ring.style.top = `${centerY}px`;
  arena.appendChild(ring);

  buttonText.textContent = 'CLICK NOW';
  button.classList.add('revealed');
  showTaunt('Orbital strike! The copies are gone! ☄️');

  setTimeout(() => {
    beam.remove();
    ring.remove();
  }, 900);
});

function win() {
  won = true;
  clearInterval(timerId);
  timerEl.textContent = formatTime(Date.now() - startTime);
  progressFill.style.width = '100%';
  progressText.textContent = '100%';
  winDetails.textContent = `You used ${escapes} moves and found the real button in ${timerEl.textContent}!`;
  winCard.classList.add('show');
  allTargets().forEach(target => target.style.display = 'none');
}

function resetGame() {
  won = false;
  tries = 0;
  escapes = 0;
  defenseStage = 0;
  shieldActive = false;
  startTime = Date.now();
  triesEl.textContent = '0';
  escapesEl.textContent = '0';
  timerEl.textContent = '00:00';
  progressFill.style.width = '0%';
  progressText.textContent = '0%';
  winCard.classList.remove('show');
  taunt.classList.remove('show');
  defenseStatus.textContent = 'Sword ready';
  orbitalButton.disabled = true;
  orbitalButton.className = '';
  orbitalCharge.textContent = 'Locked';

  document.querySelectorAll('.target-button.clone').forEach(copy => copy.remove());
  button.style.display = 'block';
  button.style.left = '50%';
  button.style.top = '48%';
  button.style.transform = 'translate(-50%, -50%) rotate(-2deg)';
  buttonText.textContent = 'CLICK ME';
  button.className = 'target-button';
  button.dataset.copy = '';

  ['swordDefense', 'shieldDefense', 'copyDefense'].forEach(id => {
    document.getElementById(id).classList.remove('used');
  });

  clearInterval(timerId);
  timerId = setInterval(updateTimer, 500);
}

bindTarget(button);
document.getElementById('resetButton').addEventListener('click', resetGame);
document.getElementById('playAgainButton').addEventListener('click', resetGame);

document.getElementById('playButton').addEventListener('click', () => {
  menuView.classList.add('hidden');
  gameView.classList.remove('hidden');
  resetGame();
});

document.getElementById('backButton').addEventListener('click', () => {
  gameView.classList.add('hidden');
  menuView.classList.remove('hidden');
  clearInterval(timerId);
});

resetGame();
