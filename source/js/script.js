(function ($) {
	'use strict';

	// Sticky Menu
	$(window).scroll(function () {
		var height = $('.top-header').innerHeight();
		if ($('header').offset().top > 10) {
			$('.top-header').addClass('hide');
			$('.navigation').addClass('nav-bg');
			$('.navigation').css('margin-top', '-' + height + 'px');
		} else {
			$('.top-header').removeClass('hide');
			$('.navigation').removeClass('nav-bg');
			$('.navigation').css('margin-top', '-' + 0 + 'px');
		}
	});

	// Current year in footer
	$('[data-year]').text(new Date().getFullYear());

	// Job application form: opens the applicant's email app with the details filled in,
	// so they can attach their CV before sending
	$('[data-mailto-form]').on('submit', function (e) {
		e.preventDefault();
		var form = this;
		var to = String($(form).data('mailto-form'));
		var get = function (name) {
			var field = form.elements[name];
			return field ? $.trim(field.value) : '';
		};
		var subject = 'Job application: ' + get('role') + ' - ' + get('name');
		var body = [
			'Name: ' + get('name'),
			'Phone / WhatsApp: ' + get('phone'),
			'Email: ' + get('email'),
			'City: ' + get('city'),
			'Role: ' + get('role'),
			'Teach: ' + get('mode'),
			'FIDE ID: ' + get('fide_id'),
			'FIDE rating: ' + get('rating'),
			'Teaching experience: ' + get('experience'),
			'',
			get('message'),
			'',
			'(CV attached)'
		].join('\n');
		window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
	});

	// Contact form: no server on GitHub Pages, so send the details as a WhatsApp message
	$('[data-whatsapp-form]').on('submit', function (e) {
		e.preventDefault();
		var form = this;
		var number = String($(form).data('whatsapp-form'));
		var get = function (name) {
			var field = form.elements[name];
			return field ? $.trim(field.value) : '';
		};
		var lines = [
			'Hello Chathuram Chess Academy, I would like to book a free trial class.',
			'',
			'Name: ' + get('name'),
			'Phone: ' + get('phone'),
			'City: ' + get('city'),
			'Student age: ' + get('age'),
			'Level: ' + get('program'),
			'In person or online: ' + get('mode')
		];
		if (get('message')) {
			lines.push('', get('message'));
		}
		window.open('https://wa.me/' + number + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
	});

})(jQuery);

// Scroll rails: as the page scrolls, the square under the pawn vanishes in a
// puff of cloud and the pawn drops onto the next square. On the last square it
// becomes a queen. Wide screens get a column down the left edge
// (data-axis="y"); laptops and phones get a row under the menu ("x").
(function () {
	'use strict';

	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var rails = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-rail]')).map(function (el) {
		var spinner = el.querySelector('.scroll-rail-spin');
		return {
			el: el,
			axis: el.getAttribute('data-axis') === 'x' ? 'x' : 'y',
			track: el.querySelector('.scroll-rail-track'),
			tiles: Array.prototype.slice.call(el.querySelectorAll('.scroll-rail-tile')),
			piece: el.querySelector('.scroll-rail-piece'),
			spinner: spinner,
			imgs: Array.prototype.slice.call(spinner.querySelectorAll('img')),
			current: -1
		};
	});
	if (!rails.length) {
		return;
	}
	var queued = false;

	var replay = function (rail, cls) {
		rail.spinner.classList.remove('is-landing', 'is-promoting');
		// restart the CSS animation
		rail.spinner.getBoundingClientRect();
		rail.spinner.classList.add(cls);
	};

	// the middle of a square, in the coordinates of the track's container
	var centre = function (rail, tile) {
		return {
			x: rail.track.offsetLeft + tile.offsetLeft + tile.offsetWidth / 2,
			y: rail.track.offsetTop + tile.offsetTop + tile.offsetHeight / 2
		};
	};

	var puff = function (rail, tile) {
		if (reduceMotion) {
			return;
		}
		var c = centre(rail, tile);
		var cloud = document.createElement('span');
		cloud.className = 'rail-puff';
		cloud.style.left = c.x + 'px';
		cloud.style.top = c.y + 'px';
		cloud.innerHTML = '<span></span><span></span><span></span><span></span><span></span>';
		rail.track.parentNode.appendChild(cloud);
		window.setTimeout(function () {
			cloud.parentNode.removeChild(cloud);
		}, 1100);
	};

	var render = function (rail, progress) {
		// hidden at this screen size
		if (rail.el.offsetWidth === 0) {
			rail.current = -1;
			return;
		}
		var last = rail.tiles.length - 1;
		var f = progress * last;
		var index = Math.min(last, Math.floor(f + 0.0001));
		// the pawn wobbles a little as it gets ready to drop
		rail.spinner.style.rotate = (index === last ? 0 : (f - index) * 6) + 'deg';

		if (index === rail.current) {
			return;
		}
		var first = rail.current === -1;
		rail.tiles.forEach(function (t, i) {
			var gone = i < index;
			if (gone && !t.classList.contains('is-poofed') && !first) {
				puff(rail, t);
			}
			t.classList.toggle('is-poofed', gone);
			t.classList.toggle('is-current', i === index);
		});
		var c = centre(rail, rail.tiles[index]);
		rail.piece.classList.toggle('is-falling', !first && index > rail.current);
		rail.piece.style.transform = rail.axis === 'x' ? 'translateX(' + c.x + 'px)' : 'translateY(' + c.y + 'px)';

		var name = index === last ? 'queen' : 'pawn';
		var changed = rail.imgs.some(function (img) {
			return img.classList.contains('is-current') !== (img.getAttribute('data-piece') === name);
		});
		rail.imgs.forEach(function (img) {
			img.classList.toggle('is-current', img.getAttribute('data-piece') === name);
		});
		if (!first) {
			replay(rail, changed ? 'is-promoting' : 'is-landing');
		}
		rail.current = index;
	};

	var update = function () {
		queued = false;
		var max = document.documentElement.scrollHeight - window.innerHeight;
		var progress = max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0;
		rails.forEach(function (rail) {
			render(rail, progress);
		});
	};

	var request = function () {
		if (!queued) {
			queued = true;
			window.requestAnimationFrame(update);
		}
	};

	// tapping a square scrolls the page to the point where the pawn stands on it
	rails.forEach(function (rail) {
		var last = rail.tiles.length - 1;
		rail.tiles.forEach(function (tile, i) {
			tile.addEventListener('click', function () {
				var max = document.documentElement.scrollHeight - window.innerHeight;
				// aim at the middle of the square's stretch of the page
				var target = i === 0 ? 0 : (i === last ? max : Math.round(max * (i + 0.05) / last));
				window.scrollTo({ top: target, behavior: reduceMotion ? 'auto' : 'smooth' });
			});
		});
	});

	window.addEventListener('scroll', request, { passive: true });
	window.addEventListener('resize', function () {
		// recalculate positions for the new layout
		rails.forEach(function (rail) {
			rail.current = -1;
		});
		request();
	});
	window.addEventListener('load', request);
	update();
})();

// Pawn path: the mascot hops up one slanted square per level,
// from 01 Beginner to 08 Grand Master. On the last square it promotes,
// turning into a queen, knight, rook and bishop: every pawn can be more.
(function () {
	'use strict';

	var root = document.querySelector('[data-pawn-path]');
	if (!root) {
		return;
	}

	var tiles = Array.prototype.slice.call(root.querySelectorAll('.pp-tile'));
	var pawn = root.querySelector('.pp-pawn');
	var spin = root.querySelector('.pp-spin');
	var toggle = root.querySelector('.pawn-path-toggle');
	var captionLevel = root.querySelector('.pp-caption-level');
	var captionName = root.querySelector('.pp-caption-name');
	var last = tiles.length - 1;
	var promotions = ['queen', 'knight', 'rook', 'bishop'];
	var names = { pawn: 'Pawn', queen: 'Queen', knight: 'Knight', rook: 'Rook', bishop: 'Bishop' };
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	// spin around the middle of the piece, not its feet
	var PIVOT = 72;

	var pos = function (i) {
		return { x: parseFloat(tiles[i].getAttribute('data-x')), y: parseFloat(tiles[i].getAttribute('data-y')) };
	};
	// moves are drawn frame by frame through the SVG transform attribute,
	// which every browser (iPhone Safari included) animates reliably
	var at = function (x, y) {
		pawn.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
	};
	var turn = function (deg, sx, sy) {
		spin.setAttribute('transform', 'translate(0 -' + PIVOT + ') rotate(' + deg.toFixed(2) + ') translate(0 ' + PIVOT + ') scale(' + sx.toFixed(3) + ' ' + sy.toFixed(3) + ')');
	};
	var ease = function (t) {
		return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
	};
	var bump = function (t, from, to) {
		// 0 outside [from, to], rising to 1 and back in between
		if (t <= from || t >= to) {
			return 0;
		}
		return Math.sin(Math.PI * (t - from) / (to - from));
	};
	var tween = function (duration, frame, done) {
		var startTime = null;
		var tick = function (now) {
			if (startTime === null) {
				startTime = now;
			}
			var t = Math.min(1, (now - startTime) / duration);
			frame(t);
			if (t < 1) {
				window.requestAnimationFrame(tick);
			} else if (done) {
				done();
			}
		};
		window.requestAnimationFrame(tick);
	};
	var caption = function (level, name) {
		if (captionLevel) {
			captionLevel.textContent = level;
			captionName.textContent = name;
		}
	};
	var place = function (i) {
		var p = pos(i);
		at(p.x, p.y);
		caption('Level ' + tiles[i].getAttribute('data-level'), tiles[i].getAttribute('data-name'));
	};
	var become = function (piece) {
		Array.prototype.forEach.call(root.querySelectorAll('.pp-piece'), function (g) {
			g.classList.toggle('is-current', g.getAttribute('data-piece') === piece);
		});
	};
	var clear = function () {
		tiles.forEach(function (t) {
			t.classList.remove('is-target', 'is-visited', 'is-home');
		});
	};

	if (reduceMotion) {
		place(last);
		tiles[last].classList.add('is-target', 'is-home');
		return;
	}

	var current = 0;
	tiles[0].classList.add('is-target', 'is-home');
	var timer = null;
	var playing = false;
	var paused = false;
	var visible = true;
	var busy = false;

	var wait = function (ms, fn) {
		if (playing) {
			timer = window.setTimeout(fn, ms);
		}
	};

	// one jump: a slow, soft hop along an arc with a slight lean, no spinning
	var jump = function (from, to, opts, done) {
		var a = pos(from);
		var b = pos(to);
		// always the same small forward lean, never switching sides
		var lean = opts.lean === undefined ? 4 : opts.lean;
		var duration = opts.duration || 1100;
		busy = true;
		tween(duration, function (t) {
			// hold, take off, fly along an arc, land
			var u = ease(Math.min(1, Math.max(0, (t - 0.15) / 0.75)));
			at(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - opts.lift * Math.sin(Math.PI * u));
			// a little squash before take-off and on landing, a slight lean in the air
			var squash = 0.05 * bump(t, 0, 0.2) + 0.04 * bump(t, 0.82, 1);
			turn(lean * bump(t, 0.15, 0.9), 1 + squash, 1 - squash * 1.2);
		}, function () {
			busy = false;
			turn(0, 1, 1);
			done();
		});
		if (opts.swapTo) {
			window.setTimeout(function () {
				become(opts.swapTo);
				if (opts.onSwap) {
					opts.onSwap();
				}
			}, duration * 0.5);
		}
	};

	var step;

	var promote = function (k) {
		if (!playing) {
			return;
		}
		if (k === promotions.length) {
			wait(1400, function () {
				tween(300, function (t) {
					pawn.setAttribute('opacity', (1 - t).toFixed(2));
				}, function () {
					clear();
					become('pawn');
					current = 0;
					place(0);
					tiles[0].classList.add('is-target', 'is-home');
					tween(300, function (t) {
						pawn.setAttribute('opacity', t.toFixed(2));
					});
					wait(700, step);
				});
			});
			return;
		}
		var piece = promotions[k];
		var onSwap = function () {
			caption('Promotion', 'Pawn \u2192 ' + names[piece]);
		};
		jump(last, last, { lift: 40, lean: 0, duration: 1200, swapTo: piece, onSwap: onSwap }, function () {
			wait(1100, function () {
				promote(k + 1);
			});
		});
	};

	step = function () {
		if (!playing) {
			return;
		}
		if (current === last) {
			promote(0);
			return;
		}
		var next = current + 1;
		tiles[next].classList.add('is-target');
		wait(300, function () {
			jump(current, next, { lift: 34 }, function () {
				// the square the pawn now stands on stays saffron; the ones behind turn grey
				for (var i = 0; i < next; i++) {
					tiles[i].classList.remove('is-target', 'is-home');
					tiles[i].classList.add('is-visited');
				}
				// the pawn clicks into the socket of its new block
				tiles[next].classList.add('is-home');
				current = next;
				place(current);
				wait(current === last ? 500 : 450, step);
			});
		});
	};

	var start = function () {
		if (playing || paused || !visible || document.hidden) {
			return;
		}
		playing = true;
		// a jump already in flight carries on into the next step by itself
		if (!busy) {
			step();
		}
	};
	var stop = function () {
		playing = false;
		window.clearTimeout(timer);
	};

	place(0);

	if ('IntersectionObserver' in window) {
		new IntersectionObserver(function (entries) {
			visible = entries[0].isIntersecting;
			if (visible) {
				start();
			} else {
				stop();
			}
		}).observe(root);
	}
	document.addEventListener('visibilitychange', function () {
		if (document.hidden) {
			stop();
		} else {
			start();
		}
	});

	if (toggle) {
		toggle.hidden = false;
		toggle.addEventListener('click', function () {
			paused = !paused;
			toggle.setAttribute('aria-pressed', String(paused));
			toggle.querySelector('.pawn-path-toggle-label').textContent = paused ? 'Play' : 'Pause';
			if (paused) {
				stop();
			} else {
				start();
			}
		});
	}

	start();
})();
