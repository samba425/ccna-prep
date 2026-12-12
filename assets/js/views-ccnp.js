/* More courses: the CCNP Automation (350-901) classroom, shown inside this site.
   It is a complete second app in ccnp/ with its own progress, so it loads in a frame. */
(function () {
  const Z = window.Z2H, h = Z.h;
  Z.views.ccnp = function (host, p) {
    const src = 'ccnp/index.html?embed=1' + (p.params.get('go') ? '#/' + p.params.get('go') : '');
    const frame = h('iframe', { class: 'ccnp-frame', src, title: 'CCNP Automation 350-901 classroom', allow: 'clipboard-write', loading: 'eager' });
    host.classList.add('ccnp-host');
    Z.onLeave && Z.onLeave(() => host.classList.remove('ccnp-host'));
    host.append(h('div', { class: 'ccnp-bar' }, h('b', null, 'CCNP Automation 350-901'), h('span', { class: 'muted small' }, 'Lessons, 404 video questions, labs and mock exams. Progress here is saved separately from CCNA.'),
      h('a', { class: 'btn sm', href: 'ccnp/index.html', target: '_blank', rel: 'noopener' }, 'Open in its own tab')), frame);
  };
  /* The CCNA Question Desk: the full 1,985-question bank with explanations, in study-desk/. */
  Z.views.desk = function (host) {
    const frame = h('iframe', { class: 'ccnp-frame', src: 'study-desk/index.html', title: 'CCNA Question Desk', loading: 'eager' });
    host.classList.add('ccnp-host');
    Z.onLeave && Z.onLeave(() => host.classList.remove('ccnp-host'));
    host.append(h('div', { class: 'ccnp-bar' }, h('b', null, 'CCNA Question Desk'), h('span', { class: 'muted small' }, '1,985 exam questions with answers, explanations, drag and drop, labs and mock exams. Progress here is saved separately.'),
      h('a', { class: 'btn sm', href: 'study-desk/index.html', target: '_blank', rel: 'noopener' }, 'Open in its own tab')), frame);
  };
})();
