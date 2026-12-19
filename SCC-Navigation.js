const navigation = document.querySelector('#nav');
const menuToggle = document.querySelector('.nav-toggle');
const groupToggles = navigation.querySelectorAll('.nav-group-toggle');

function setGroup(toggle, open) {
  toggle.setAttribute('aria-expanded', open);
  document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
}

function closeGroups() {
  groupToggles.forEach(toggle => setGroup(toggle, false));
}

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', open);
  if (!open) closeGroups();
}

menuToggle.addEventListener('click', () => {
  setMenu(!navigation.classList.contains('open'));
});

groupToggles.forEach(toggle => {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'false';
    closeGroups();
    setGroup(toggle, open);
  });
});

navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});

document.addEventListener('click', event => {
  if (!navigation.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const openGroup = navigation.querySelector('.nav-group-toggle[aria-expanded="true"]');
  if (openGroup) {
    closeGroups();
    openGroup.focus();
  } else if (navigation.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

window.matchMedia('(max-width: 1100px)').addEventListener('change', () => setMenu(false));
