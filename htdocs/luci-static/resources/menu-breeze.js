/*
 * LuCI Breeze Theme - navigation
 * Sidebar tree in the style of KDE System Settings, plus the usual tab and
 * mode menus. Menu titles come from the LuCI menu tree and go through _(),
 * so all text is translated by LuCI itself.
 * Tab/mode menu logic follows the LuCI Bootstrap theme (Apache-2.0).
 * Copyright 2026 Siriuns, licensed under the Apache License 2.0
 */
'use strict';
'require baseclass';
'require rpc';
'require ui';

/* KDE Plasma accent colour presets (plasma-workspace AccentColorUI.qml),
 * reordered so the Breeze default comes first */
const ACCENT_DEFAULT = '#3daee9';
const ACCENT_PRESETS = [
	'#3daee9', '#e93a9a', '#e93d58', '#e9643a', '#e8cb2d',
	'#3dd425', '#00d3b8', '#b875dc', '#926ee4', '#686b6f'
];

const callUciSet = rpc.declare({
	object: 'uci',
	method: 'set',
	params: [ 'config', 'section', 'values' ]
});

const callUciDelete = rpc.declare({
	object: 'uci',
	method: 'delete',
	params: [ 'config', 'section', 'option' ]
});

const callUciCommit = rpc.declare({
	object: 'uci',
	method: 'commit',
	params: [ 'config' ]
});

return baseclass.extend({
	__init__() {
		this.initSidebarToggle();
		this.initAccentPicker();
		ui.menu.load().then((tree) => this.render(tree));
	},

	render(tree) {
		let node = tree;
		let url = '';

		this.renderModeMenu(tree);

		if (L.env.dispatchpath.length >= 3) {
			for (let i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}

			if (node)
				this.renderTabMenu(node, url);
		}
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach((child) => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			const className = 'tabmenu-item-%s %s'.format(child.name, isActive ? 'active' : '');

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	toggleCategory(li, open) {
		const head = li.querySelector('.bz-cat-head');

		li.classList.toggle('open', open);
		head.setAttribute('aria-expanded', open ? 'true' : 'false');
	},

	renderMainMenu(tree, url) {
		const ul = document.querySelector('#topmenu');
		const children = ui.menu.getChildren(tree);
		const path = L.env.dispatchpath;

		children.forEach((child) => {
			const subchildren = ui.menu.getChildren(child);
			const isActive = (path[1] == child.name);
			const li = E('li', {
				'class': 'bz-cat' + (isActive ? ' active' : ''),
				'data-name': child.name
			});

			const label = [
				E('span', { 'class': 'bz-icon', 'aria-hidden': 'true' }),
				E('span', { 'class': 'bz-label' }, [ _(child.title) ])
			];

			if (subchildren.length) {
				const head = E('a', {
					'class': 'bz-cat-head',
					'href': '#',
					'role': 'button',
					'aria-expanded': 'false',
					'click': (ev) => {
						ev.preventDefault();
						this.toggleCategory(li, !li.classList.contains('open'));
					}
				}, label.concat([ E('span', { 'class': 'bz-chevron', 'aria-hidden': 'true' }) ]));

				const sub = E('ul', { 'class': 'bz-sub' });

				subchildren.forEach((subchild) => {
					const subActive = isActive && (path[2] == subchild.name);

					sub.appendChild(E('li', {
						'class': subActive ? 'active' : '',
						'data-name': subchild.name
					}, [
						E('a', {
							'href': L.url(url, child.name, subchild.name),
							'aria-current': subActive ? 'page' : null
						}, [ _(subchild.title) ])
					]));
				});

				li.appendChild(head);
				li.appendChild(sub);
				this.toggleCategory(li, isActive);
			}
			else {
				li.appendChild(E('a', {
					'class': 'bz-cat-head',
					'href': L.url(url, child.name),
					'aria-current': isActive ? 'page' : null
				}, label));
			}

			ul.appendChild(li);
		});

		ul.style.display = '';

		return ul;
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
				E('a', { 'href': L.url(child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		if (ul.children.length > 1)
			ul.style.display = '';
	},

	/* Accent colour: preview locally, persist as luci.main.breeze_accent */
	applyAccent(color) {
		const root = document.documentElement;
		const r = parseInt(color.substr(1, 2), 16);
		const g = parseInt(color.substr(3, 2), 16);
		const b = parseInt(color.substr(5, 2), 16);

		root.style.setProperty('--bz-hl-rgb', `${r}, ${g}, ${b}`);
		root.style.setProperty('--bz-on-hl',
			(0.2126 * r + 0.7152 * g + 0.0722 * b > 160) ? '#232629' : '#fcfcfc');

		/* like KDE: a custom accent also colours links, the default keeps Breeze's link colour */
		root.style.setProperty('--bz-link',
			(color == ACCENT_DEFAULT) ? 'var(--bz-link-default)' : color);
	},

	saveAccent(color) {
		const req = (color == ACCENT_DEFAULT)
			? callUciDelete('luci', 'main', 'breeze_accent')
			: callUciSet('luci', 'main', { breeze_accent: color });

		return req
			.then(() => callUciCommit('luci'))
			.catch((err) => console.warn('breeze: accent not saved', err));
	},

	initAccentPicker() {
		const host = document.querySelector('#bz-accent');

		if (!host)
			return;

		let current = (host.dataset.accent || ACCENT_DEFAULT).toLowerCase();

		const btn = E('button', {
			'type': 'button',
			'class': 'bz-accent-btn',
			'title': _('Theme'),
			'aria-label': _('Theme'),
			'aria-haspopup': 'true',
			'aria-expanded': 'false'
		});

		const picker = E('input', { 'type': 'color', 'value': current });
		const custom = E('label', { 'class': 'bz-swatch bz-swatch-custom' }, [ picker ]);
		const swatches = ACCENT_PRESETS.map((c) => E('button', {
			'type': 'button',
			'class': 'bz-swatch',
			'style': `--c:${c}`,
			'title': c.toUpperCase(),
			'aria-label': c.toUpperCase(),
			'data-color': c
		}));

		const pop = E('div', { 'class': 'bz-accent-pop', 'hidden': '' }, swatches.concat([ custom ]));

		const mark = () => {
			const isPreset = ACCENT_PRESETS.includes(current);

			swatches.forEach((sw) =>
				sw.setAttribute('aria-pressed', sw.dataset.color == current ? 'true' : 'false'));

			custom.setAttribute('aria-pressed', isPreset ? 'false' : 'true');
			custom.title = isPreset ? '' : current.toUpperCase();

			if (isPreset)
				custom.style.removeProperty('--c');
			else
				custom.style.setProperty('--c', current);
		};

		const choose = (color, persist) => {
			current = color.toLowerCase();
			this.applyAccent(current);
			mark();

			if (persist)
				this.saveAccent(current);
		};

		const setOpen = (open) => {
			pop.hidden = !open;
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		};

		btn.addEventListener('click', () => setOpen(pop.hidden));

		swatches.forEach((sw) => sw.addEventListener('click', () => {
			choose(sw.dataset.color, true);
			setOpen(false);
		}));

		picker.addEventListener('input', () => choose(picker.value, false));
		picker.addEventListener('change', () => choose(picker.value, true));

		document.addEventListener('click', (ev) => {
			if (!pop.hidden && !host.contains(ev.target))
				setOpen(false);
		});

		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape' && !pop.hidden) {
				setOpen(false);
				btn.focus();
			}
		});

		mark();
		host.appendChild(btn);
		host.appendChild(pop);
	},

	initSidebarToggle() {
		const btn = document.querySelector('#bz-menu-toggle');
		const scrim = document.querySelector('#bz-scrim');

		if (!btn)
			return;

		const setOpen = (open) => {
			document.body.classList.toggle('bz-sidebar-open', open);
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		};

		btn.addEventListener('click', () =>
			setOpen(!document.body.classList.contains('bz-sidebar-open')));

		if (scrim)
			scrim.addEventListener('click', () => setOpen(false));

		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape' && document.body.classList.contains('bz-sidebar-open'))
				setOpen(false);
		});
	}
});
