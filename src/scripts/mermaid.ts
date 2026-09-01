import mermaid from 'mermaid';

function getThemeConfig(isDark: boolean) {
	return {
		startOnLoad: false,
		theme: (isDark ? 'dark' : 'neutral') as 'dark' | 'neutral',
		securityLevel: 'loose' as const,
		fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		themeVariables: isDark
			? {
					darkMode: true,
					background: '#090a0f',
					mainBkg: '#12151f',
					nodeBorder: '#3b82f6',
					clusterBkg: '#0d1117',
					clusterBorder: '#30363d',
					defaultLinkColor: '#94a3b8',
					titleColor: '#f1f5f9',
					edgeLabelBackground: '#1e293b',
					nodeTextColor: '#f8fafc',
					actorTextColor: '#f8fafc',
					actorLineColor: '#64748b',
					signalColor: '#cbd5e1',
					labelBoxBkgColor: '#1e293b',
					labelBoxBorderColor: '#475569',
					labelTextColor: '#f8fafc',
					loopTextColor: '#f8fafc',
				}
			: {
					darkMode: false,
					background: '#ffffff',
					mainBkg: '#f8fafc',
					nodeBorder: '#2563eb',
					clusterBkg: '#f1f5f9',
					clusterBorder: '#cbd5e1',
					defaultLinkColor: '#64748b',
					titleColor: '#0f172a',
					edgeLabelBackground: '#ffffff',
					nodeTextColor: '#0f172a',
					actorTextColor: '#0f172a',
					actorLineColor: '#94a3b8',
					signalColor: '#475569',
					labelBoxBkgColor: '#ffffff',
					labelBoxBorderColor: '#cbd5e1',
					labelTextColor: '#0f172a',
					loopTextColor: '#0f172a',
				},
	};
}

let renderCounter = 0;

async function renderDiagram(container: HTMLElement, rawCode: string, isDark: boolean) {
	mermaid.initialize(getThemeConfig(isDark));
	renderCounter++;
	const id = `kbc-mermaid-${Date.now()}-${renderCounter}`;
	try {
		const { svg } = await mermaid.render(id, rawCode);
		container.innerHTML = svg;
	} catch (err) {
		console.error('Failed to render Mermaid diagram:', err);
		container.innerHTML = `<pre class="mermaid-error"><code>${rawCode}</code></pre>`;
	}
}

export function initMermaid() {
	if (typeof window === 'undefined') return;

	const preElements = document.querySelectorAll<HTMLElement>('pre[data-language="mermaid"]');
	if (!preElements.length) return;

	const isDark = document.documentElement.dataset.theme !== 'light';

	preElements.forEach((pre) => {
		const expressiveCode = pre.closest('.expressive-code');
		const target = (expressiveCode as HTMLElement) || pre;

		if (target.dataset.mermaidRendered === 'true') return;
		target.dataset.mermaidRendered = 'true';

		let rawCode = '';
		const lines = pre.querySelectorAll('.ec-line');
		if (lines.length > 0) {
			rawCode = Array.from(lines)
				.map((el) => el.textContent || '')
				.join('\n');
		} else {
			rawCode = pre.innerText || pre.textContent || '';
		}
		rawCode = rawCode.trim();

		if (!rawCode) return;

		const wrapper = document.createElement('div');
		wrapper.className = 'kbc-mermaid-container';
		wrapper.dataset.rawCode = rawCode;

		target.replaceWith(wrapper);
		renderDiagram(wrapper, rawCode, isDark);
	});
}

function updateThemeForDiagrams() {
	const containers = document.querySelectorAll<HTMLElement>('.kbc-mermaid-container');
	if (!containers.length) return;

	const isDark = document.documentElement.dataset.theme !== 'light';
	containers.forEach((container) => {
		const rawCode = container.dataset.rawCode;
		if (rawCode) {
			renderDiagram(container, rawCode, isDark);
		}
	});
}

// Global initialization and theme observer
if (typeof window !== 'undefined') {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', () => initMermaid());
	} else {
		initMermaid();
	}

	document.addEventListener('astro:page-load', () => initMermaid());

	// Observe theme switches (Starlight toggles data-theme="dark" | "light" on <html>)
	const observer = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
				updateThemeForDiagrams();
			}
		}
	});
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme'],
	});
}
