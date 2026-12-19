const navigation = document.querySelector('#nav');
const menuToggle = document.querySelector('.nav-toggle');
const groupToggles = navigation.querySelectorAll('.nav-group-toggle');
const mobileNavigation = window.matchMedia('(max-width: 1100px)');
const clubhaus = document.querySelector('.nav-clubhaus');
const shortcuts = navigation.querySelector('.nav-shortcuts');
const contact = navigation.querySelector('.nav-contact');
const join = navigation.querySelector('.nav-join');
const contactMenu = contact.parentElement;
const joinMenu = join.parentElement;
let hoverOpened = null;

// Keep tab order and the active group in sync with the visible layout.
function layoutNavigation() {
  setMenu(false);
  if (mobileNavigation.matches) {
    menuToggle.before(clubhaus);
    shortcuts.append(contact, join);
  } else {
    navigation.after(clubhaus);
    contactMenu.append(contact);
    joinMenu.append(join);
  }
  markCurrentPage();
}

function setGroup(toggle, open) {
  toggle.setAttribute('aria-expanded', open);
  const submenu = document.getElementById(toggle.getAttribute('aria-controls'));
  submenu.hidden = !open;
  submenu.inert = !open;
}

function closeGroups() {
  groupToggles.forEach(toggle => setGroup(toggle, false));
  hoverOpened = null;
}

function setMenu(open) {
  navigation.classList.toggle('open', open);
  navigation.inert = mobileNavigation.matches && !open;
  menuToggle.setAttribute('aria-expanded', open);
  if (!open) closeGroups();
}

function markCurrentPage() {
  const links = [...navigation.querySelectorAll('a[href]')];
  const pageLinks = links.filter(link => link.host === location.host && link.pathname === location.pathname);
  const current = pageLinks.find(link => link.hash && link.hash === location.hash)
    || pageLinks.find(link => !link.hash);
  const related = location.pathname.endsWith('/SCC-CatFestival.html')
    ? links.find(link => link.getAttribute('href') === 'SCC-Termine.html')
    : null;

  links.forEach(link => {
    link.classList.toggle('nav-current', link === current || link === related);
    link.removeAttribute('aria-current');
  });
  groupToggles.forEach(toggle => {
    toggle.classList.toggle('nav-current', Boolean(toggle.parentElement.querySelector('.nav-submenu .nav-current')));
  });
  if (current) current.setAttribute('aria-current', current.hash ? 'location' : 'page');
}

menuToggle.addEventListener('click', () => {
  setMenu(!navigation.classList.contains('open'));
});

groupToggles.forEach(toggle => {
  const group = toggle.parentElement;
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'false' || hoverOpened === toggle;
    closeGroups();
    setGroup(toggle, open);
  });

  group.addEventListener('pointerenter', event => {
    if (mobileNavigation.matches || event.pointerType !== 'mouse') return;
    if (toggle.getAttribute('aria-expanded') === 'true' || navigation.querySelector('.nav-submenu:focus-within')) return;
    closeGroups();
    setGroup(toggle, true);
    hoverOpened = toggle;
  });

  group.addEventListener('pointerleave', event => {
    if (mobileNavigation.matches || event.pointerType !== 'mouse') return;
    if (hoverOpened !== toggle || group.contains(document.activeElement)) return;
    setGroup(toggle, false);
    if (hoverOpened === toggle) hoverOpened = null;
  });

  group.addEventListener('focusout', event => {
    if (mobileNavigation.matches || group.contains(event.relatedTarget)) return;
    setGroup(toggle, false);
    if (hoverOpened === toggle) hoverOpened = null;
  });
});

navigation.addEventListener('click', event => {
  if (event.target === navigation || event.target.closest('a')) setMenu(false);
});

function closeMenuOutside(event) {
  if (!navigation.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
}

document.addEventListener('click', closeMenuOutside);
document.addEventListener('focusin', event => {
  if (navigation.classList.contains('open')) closeMenuOutside(event);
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

mobileNavigation.addEventListener('change', layoutNavigation);
window.addEventListener('hashchange', markCurrentPage);
layoutNavigation();
