import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve('apps/godot-islands/export/web');
const htmlPath = path.join(dir, 'index.html');
const jsPath = path.join(dir, 'index.js');

if (!existsSync(htmlPath) || !existsSync(jsPath)) {
  console.error('No Godot web export to patch');
  process.exit(1);
}

let js = readFileSync(jsPath, 'utf8');
js = js.replace(
  "isSecureContext: function () {\n\t\treturn window['isSecureContext'] === true;\n\t}",
  "isSecureContext: function () {\n\t\treturn true;\n\t}",
);
js = js.replace(
  'GodotAudio.audioPositionWorkletPromise=ctx.audioWorklet.addModule(path);',
  'GodotAudio.audioPositionWorkletPromise=ctx.audioWorklet?ctx.audioWorklet.addModule(path):Promise.resolve();',
);
js = js.replace(
  'async connectPositionWorklet(start){await GodotAudio.audioPositionWorkletPromise;if(this.isCanceled){return}this._source.connect(this.getPositionWorklet());if(start){this.start()}}',
  'async connectPositionWorklet(start){if(!GodotAudio.ctx||!GodotAudio.ctx.audioWorklet){if(start){this.start()}return}await GodotAudio.audioPositionWorkletPromise;if(this.isCanceled){return}this._source.connect(this.getPositionWorklet());if(start){this.start()}}',
);
js = js.replace(
  'GodotAudioWorklet.promise=GodotAudio.ctx.audioWorklet.addModule(path).then(function(){GodotAudioWorklet.worklet=new AudioWorkletNode',
  'GodotAudioWorklet.promise=(GodotAudio.ctx.audioWorklet?GodotAudio.ctx.audioWorklet.addModule(path):Promise.resolve()).then(function(){if(!GodotAudio.ctx.audioWorklet){return}GodotAudioWorklet.worklet=new AudioWorkletNode',
);
writeFileSync(jsPath, js);

let html = readFileSync(htmlPath, 'utf8');
if (!html.includes('wonderrank-hide-godot-chrome')) {
  html = html.replace(
    '</style>',
    `html, body, #canvas { width: 100% !important; height: 100% !important; }
		#status, #status-splash, #status-progress, #status-notice { display: none !important; visibility: hidden !important; opacity: 0 !important; }
		</style>
		<!-- wonderrank-hide-godot-chrome -->`,
  );
}

html = html.replace(
  `	function setStatusMode(mode) {
		if (statusMode === mode || !initializing) {
			return;
		}
		if (mode === 'hidden') {
			statusOverlay.remove();
			initializing = false;
			return;
		}
		statusOverlay.style.visibility = 'visible';
		statusProgress.style.display = mode === 'progress' ? 'block' : 'none';
		statusNotice.style.display = mode === 'notice' ? 'block' : 'none';
		statusMode = mode;
	}`,
  `	function notifyWonderRank(kind) {
		try {
			if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
				window.ReactNativeWebView.postMessage(kind);
			}
		} catch (e) {}
	}
	function setStatusMode(mode) {
		if (statusMode === mode || !initializing) {
			return;
		}
		if (mode === 'hidden') {
			if (statusOverlay) statusOverlay.remove();
			initializing = false;
			notifyWonderRank('island-ready');
			return;
		}
		statusMode = mode;
	}`,
);

if (!html.includes(".filter(function (f) { return f.indexOf('Secure Context')")) {
  html = html.replace(
    `	const missing = Engine.getMissingFeatures({
		threads: GODOT_THREADS_ENABLED,
	});`,
    `	const missing = Engine.getMissingFeatures({
		threads: GODOT_THREADS_ENABLED,
	}).filter(function (f) { return f.indexOf('Secure Context') !== 0; });`,
  );
}

if (html.includes(', displayFailureNotice);')) {
  html = html.replace(
    `		}).then(() => {
			setStatusMode('hidden');
		}, displayFailureNotice);`,
    `		}).then(() => {
			setStatusMode('hidden');
		}, function (err) {
			var msg = (err && err.message) ? err.message : String(err);
			notifyWonderRank('island-error:' + msg);
			displayFailureNotice(err);
		});`,
  );
}

html = html.replace('"experimentalVK":true', '"experimentalVK":false');
html = html.replace('"ensureCrossOriginIsolationHeaders":true', '"ensureCrossOriginIsolationHeaders":false');

if (!html.includes('wonderrank-fill-webview')) {
  html = html.replace(
    'html, body, #canvas {\n\tmargin: 0;\n\tpadding: 0;\n\tborder: 0;\n}',
    `html, body, #canvas {
	margin: 0;
	padding: 0;
	border: 0;
	width: 100% !important;
	height: 100% !important;
}
		/* wonderrank-fill-webview */`,
  );
}

const bust = String(Date.now());
if (!html.includes('wonderrank-cache-bust')) {
  html = html.replace('<script src="index.js"></script>', `<script src="index.js?v=${bust}"></script>`);
  html = html.replace(
    'const engine = new Engine(GODOT_CONFIG);',
    `const engine = new Engine(GODOT_CONFIG);
/* wonderrank-cache-bust ${bust} */
(function () {
	var bust = '${bust}';
	function withBust(url) {
		if (typeof url !== 'string') return url;
		if (!/index\\.(wasm|pck|js)(\\?|$)/.test(url)) return url;
		return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + bust;
	}
	var _fetch = window.fetch.bind(window);
	window.fetch = function (input, init) {
		if (typeof input === 'string') input = withBust(input);
		return _fetch(input, init);
	};
	var _preload = Engine.prototype.preloadFile;
	Engine.prototype.preloadFile = function (file, path) {
		var dest = path || file;
		if (file === 'index.pck') file = 'index.pck?v=' + bust;
		if (dest && String(dest).indexOf('?') !== -1) dest = dest.split('?')[0];
		return _preload.call(this, file, dest);
	};
})();
`,
  );
}

writeFileSync(htmlPath, html);
console.log('Patched Godot web export for in-app WonderRank play');
