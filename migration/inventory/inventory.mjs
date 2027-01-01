// The order here gives format precedence to declarations and launcher templates.
// Responsibilities are orthogonal. A source-like file may be a test fixture.
const formats = [
	['declaration', /\.d\.ts$/i],
	['typescript', /\.(?:ts|tsx|mts)$/i],
	['javascript', /\.(?:[mc]?js|jsx)$/i],
	['rust', /\.rs$/i],
	['native-source', /\.(?:c|cc|cpp|h|m|mm|swift|go)$/i],
	['powershell', /\.(?:ps1|psm1)$/i],
	['shell', /\.(?:sh|fish|zsh|init)$|^resources\/(?:completions\/|linux\/(?:snap\/electron-launch|debian\/(?:postinst|postrm|prerm)\.template))/i],
	['batch', /\.(?:cmd|bat)$/i],
	['script', /\.(?:py|cs|scpt|iss|py\.template)$|\/Dockerfile$/i],
	['native-binary', /\.(?:exe|dll|nupkg)$/i],
	['json', /\.jsonc?$/i],
	['yaml', /\.ya?ml$/i],
	['toml', /\.toml$/i],
	['html', /\.html$/i],
	['stylesheet', /\.(?:css|less|scss)$/i],
	['font', /\.(?:ttf|woff2?)$/i],
	['icon', /\.(?:ico|icns|xpm)$|(?:icon[^/]*|\/icons?\/[^/]*)\.svg$|\/(?:fileicons|codicons)\/.*\.svg$/i],
	['image', /\.(?:png|webp|tiff|bmp|svg)$/i],
	['audio', /\.mp3$/i],
	['documentation', /\.(?:md|pdf)$/i],
];

const roles = [
	['attribution', /(?:^|[./_-])(?:license|thirdpartynotices|copying|notice|copyright)(?:\.txt|\.md)?$|(?:^|\/)(?:cglicenses|cgmanifest)\.json$|^extensions\/terminal-suggest\/src\/fig\/README\.md$|\/codex\/protocol\/generated\/README\.md$/i],
	['fixture', /(?:^|\/)(?:[\w-]*fixtures2?|__snapshots__|snapshots|captures|recordings|corpus|expected|test-?workspace2?|testdata|test-cases|colorize-(?:tree-sitter-)?results)\/|\/test\/(?:simulation\/cache|outcome)\/|\/keybinding\/test\/node\/[^/]+\.(?:js|txt)$|\.(?:snap|tst|(?:test|perf)\.data\.(?:js|txt)|reply\.txt|fixture\.tsx?)$|\/testworkspace\.code-workspace$/i],
	['test', /(?:^|\/)(?:tests?|vscode-(?:api|colorize(?:-perf)?)-tests|vscode-test-resolver|packageMocks)\/|\.(?:test|spec|stest)\.[cm]?[jt]sx?$|^extensions\/typescript-language-features\/src\/test-all\.ts$|^scripts\/(?:test[.-]|integration-test-)|^\.vscode-test\.js$/],
	['e2e', /\/e2e\/|^test\/(?:smoke|sanity|scenario|componentFixtures\/playwright)\/|^scripts\/test-agent-host-e2e/],
	['integration', /^test\/integration\/|\/(?:integration|integration-tests|vscode-api-tests|vscode-test-resolver)\/|\.integrationTest\.ts$|^scripts\/(?:integration-test-|test-(?:web-|remote-)?integration)/],
	['unit', /^test\/unit\/|\.(?:test|spec)\.[cm]?[jt]sx?$/],
	['gui-fixture', /\/componentFixtures\/|\.fixture\.tsx?$/],
	['application', /^(?:src|cli|copilot_shim)\//],
	['extension', /^extensions\//],
	['extension-api', /^src\/(?:vscode-dts\/|vs\/workbench\/api\/)/],
	['extension-host', /^src\/vs\/workbench\/(?:api\/.*\/extHost|services\/extensions\/)|^src\/vs\/platform\/extensions\//],
	['tooling', /^resources\/linux\/(?:debian|snap)\/|\/syntaxes\/generateTMLanguage\.js$|(?:^|\/)(?:\.?esbuild[.-]|\.eslintplugin\/|\.vscode-test\.|\.mocha-|vitest\.config\.|\.devcontainer\/)|^extensions\/copilot\/chat-lib\/script\/|^(?:build|scripts|remote|\.agents|\.vscode|\.devcontainer|\.eslint-plugin-local|\.github)\/|^extensions\/[^/]+\/(?:build\/|scripts?\/|\.vscode\/|esbuild\b)|(?:^|\/)(?:\.pnpmfile|\.mocharc|eslint\.config|oxlint\.config|gulpfile|vite\.config)\./],
	['ci', /^\.github\/(?:actions|workflows|rulesets)\/|^build\/azure-pipelines\//],
	['installation', /^build\/npm\/|install[-.]|\/(?:postinst|postrm|prerm)\.template$|\/setup-npm-registry\.ts$/i],
	['packaging', /^(?:resources\/|build\/(?:win32|darwin|linux)\/)|^build\/gulpfile\.vscode/],
	['security', /security|credential|secret|authentica|encryption|dependabot|codeql|tsec|sandbox|^\.github\/rulesets\//i],
	['localization', /\.nls\.json$|\.isl$|\/(?:l10n|i18n)\//i],
	['configuration', /(?:^|\/)(?:\.vscode\/|tsconfig|product\.json|\.editorconfig|\.nvmrc|.*\.config\.|\.gitignore|\.gitattributes)|\.(?:plist|desktop|code-workspace)$/i],
	['dependencies', /(?:^|\/)(?:package\.json|pnpm-(?:lock|workspace)\.yaml|Cargo\.(?:lock|toml)|requirements\.txt|cgmanifest\.json)$/],
	['native-dependency', /\.(?:dll|exe|nupkg)$|^build\/npm\/headers\//i],
	['vendored', /^src\/vs\/base\/(?:common\/(?:semver|marked)|browser\/dompurify)\/|\/scripts\/psreadline\/|^extensions\/terminal-suggest\/src\/fig\/|^build\/npm\/headers\/|^build\/loader\.min$/],
	['generated', /\/generated\/(?!\.gitkeep$)|\.generated\.ts$|^\.github\/workflows\/.*\.lock\.yml$|\/e2e\/coverage\/(?:protocol-surface|summary)\.json$/],
	['shell-contract', /\/terminal\/common\/scripts\/shellIntegration|^resources\/completions\//],
	['visual', /\/(?:browser\/ui|editor\/browser\/(?:view|viewParts|widget|gpu)|workbench\/browser\/(?:parts|actions\/layoutActions)|webview\/browser\/pre)\/|\.css$|\.html$|\.fixture\.tsx?$/],
];

function choose(format, tags) {
	const has = name => tags.includes(name);
	if (has('attribution')) return 'PRESERVE_LICENSE_OR_ATTRIBUTION';
	if (has('fixture')) return 'PRESERVE_AS_TEST_FIXTURE';
	if (['font', 'icon', 'image', 'audio'].includes(format)) return 'PRESERVE_AS_ASSET';
	if (format === 'documentation') return 'PRESERVE_AS_DATA';
	if (has('generated')) return 'REGENERATE';
	if (has('native-dependency')) return 'BLOCKED';
	if (['declaration', 'rust'].includes(format) || has('shell-contract')) return 'PRESERVE_FOR_COMPATIBILITY';
	if (has('vendored')) return 'REPLACE_WITH_NATIVE_EQUIVALENT';
	if (['stylesheet', 'html'].includes(format)) return 'DEFER_TO_GUI_PHASE';
	if (['typescript', 'javascript', 'native-source', 'script', 'shell', 'powershell', 'batch'].includes(format)) {
		if (has('test') || has('tooling')) return 'MIGRATE_TO_RUST_ECOSYSTEM_TOOLING';
		if (has('visual')) return 'DEFER_TO_GUI_PHASE';
		return 'MIGRATE_TO_RUST';
	}
	return 'PRESERVE_AS_DATA';
}

export function classify(path, visual, generated) {
	const format = formats.find(([, match]) => match.test(path))?.[0] ?? 'data';
	const tags = roles.filter(([, match]) => match.test(path)).map(([name]) => name);
	if (visual.has(path)) tags.push('visual-reference');
	if (generated.has(path)) tags.push('generation-marker');
	if (visual.has(path) && !tags.includes('visual')) tags.push('visual');
	if (generated.has(path) && !path.startsWith('build/') && !tags.includes('generated')) tags.push('generated');
	if (tags.includes('e2e') || tags.includes('integration') || tags.includes('fixture')) {
		const unit = tags.indexOf('unit');
		if (unit >= 0) tags.splice(unit, 1);
	}
	const owner = path.match(/^(?:src\/vs\/(?:workbench\/(?:api|services|contrib)|[^/]+)|(?:extensions|src|test)\/[^/]+|[^/]+)\//)?.[0].slice(0, -1) ?? 'root';
	return { path, owner, format, tags, disposition: choose(format, tags) };
}

export function counts(names) {
	return Object.fromEntries(Object.entries(Object.groupBy(names, name => name)).sort(([a], [b]) => a < b ? -1 : 1).map(([key, values]) => [key, values.length]));
}
