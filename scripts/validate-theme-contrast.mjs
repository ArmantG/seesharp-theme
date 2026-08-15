import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// WCAG 2.2 AA minimum for normal-sized text.
const MINIMUM_CONTRAST = 4.5;
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const requiredPair = (label, foreground, background, underlay = 'editor.background') => ({
  label,
  foreground: [foreground],
  background,
  underlay,
  required: true
});

const optionalPair = (label, foreground, background, underlay = 'editor.background') => ({
  label,
  foreground: Array.isArray(foreground) ? foreground : [foreground],
  background,
  underlay,
  required: false
});

const contrastPairs = [
  requiredPair('editor', 'editor.foreground', 'editor.background'),
  requiredPair('activity bar', 'activityBar.foreground', 'activityBar.background'),
  requiredPair(
    'activity bar badge',
    'activityBarBadge.foreground',
    'activityBarBadge.background',
    'activityBar.background'
  ),
  requiredPair('badge', 'badge.foreground', 'badge.background'),
  requiredPair('button', 'button.foreground', 'button.background'),
  requiredPair('button hover', 'button.foreground', 'button.hoverBackground'),
  requiredPair('secondary button', 'button.secondaryForeground', 'button.secondaryBackground'),
  requiredPair(
    'secondary button hover',
    'button.secondaryForeground',
    'button.secondaryHoverBackground'
  ),
  requiredPair('dropdown', 'dropdown.foreground', 'dropdown.background'),
  requiredPair(
    'suggest widget',
    'editorSuggestWidget.foreground',
    'editorSuggestWidget.background'
  ),
  optionalPair(
    'suggest widget selection',
    ['editorSuggestWidget.selectedForeground', 'editorSuggestWidget.foreground'],
    'editorSuggestWidget.selectedBackground',
    'editorSuggestWidget.background'
  ),
  requiredPair('input', 'input.foreground', 'input.background'),
  requiredPair(
    'active list selection',
    'list.activeSelectionForeground',
    'list.activeSelectionBackground',
    'sideBar.background'
  ),
  requiredPair('menu', 'menu.foreground', 'menu.background'),
  requiredPair(
    'menu selection',
    'menu.selectionForeground',
    'menu.selectionBackground',
    'menu.background'
  ),
  requiredPair('side bar', 'sideBar.foreground', 'sideBar.background'),
  optionalPair(
    'side bar section header',
    'sideBarSectionHeader.foreground',
    'sideBarSectionHeader.background',
    'sideBar.background'
  ),
  requiredPair('status bar', 'statusBar.foreground', 'statusBar.background'),
  requiredPair(
    'status bar without a folder',
    'statusBar.noFolderForeground',
    'statusBar.noFolderBackground'
  ),
  requiredPair(
    'status bar while debugging',
    'statusBar.debuggingForeground',
    'statusBar.debuggingBackground'
  ),
  requiredPair(
    'status bar item hover',
    'statusBarItem.hoverForeground',
    'statusBarItem.hoverBackground',
    'statusBar.background'
  ),
  optionalPair(
    'remote status bar item',
    'statusBarItem.remoteForeground',
    'statusBarItem.remoteBackground',
    'statusBar.background'
  ),
  optionalPair(
    'error status bar item',
    'statusBarItem.errorForeground',
    'statusBarItem.errorBackground',
    'statusBar.background'
  ),
  optionalPair(
    'warning status bar item',
    'statusBarItem.warningForeground',
    'statusBarItem.warningBackground',
    'statusBar.background'
  ),
  optionalPair(
    'prominent status bar item',
    'statusBarItem.prominentForeground',
    'statusBarItem.prominentBackground',
    'statusBar.background'
  ),
  requiredPair('active tab', 'tab.activeForeground', 'tab.activeBackground'),
  requiredPair('active title bar', 'titleBar.activeForeground', 'titleBar.activeBackground'),
  optionalPair('notifications', 'notifications.foreground', 'notifications.background'),
  optionalPair(
    'notification center header',
    'notificationCenterHeader.foreground',
    'notificationCenterHeader.background'
  ),
  optionalPair('checkbox', 'checkbox.foreground', 'checkbox.background'),
  optionalPair(
    'command center',
    'commandCenter.foreground',
    'commandCenter.background',
    'titleBar.activeBackground'
  ),
  optionalPair(
    'active command center',
    'commandCenter.activeForeground',
    'commandCenter.activeBackground',
    'commandCenter.background'
  ),
  optionalPair(
    'prominent extension button',
    'extensionButton.prominentForeground',
    'extensionButton.prominentBackground',
    'sideBar.background'
  ),
  optionalPair(
    'focused list item',
    'list.focusForeground',
    'list.focusBackground',
    'sideBar.background'
  ),
  optionalPair(
    'editor inlay hint',
    'editorInlayHint.foreground',
    'editorInlayHint.background'
  ),
  optionalPair(
    'editor type inlay hint',
    ['editorInlayHint.typeForeground', 'editorInlayHint.foreground'],
    'editorInlayHint.typeBackground'
  ),
  optionalPair(
    'editor parameter inlay hint',
    ['editorInlayHint.parameterForeground', 'editorInlayHint.foreground'],
    'editorInlayHint.parameterBackground'
  ),
  optionalPair('breadcrumbs', 'breadcrumb.foreground', 'breadcrumb.background')
];

function parseHex(color, key, themeLabel) {
  if (typeof color !== 'string') {
    throw new Error(`${themeLabel}: ${key} must be a hex color`);
  }

  const match = color.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!match) {
    throw new Error(`${themeLabel}: ${key} has unsupported color ${color}`);
  }

  const expanded =
    match[1].length <= 4
      ? [...match[1]].map((character) => character.repeat(2)).join('')
      : match[1];

  return {
    red: Number.parseInt(expanded.slice(0, 2), 16) / 255,
    green: Number.parseInt(expanded.slice(2, 4), 16) / 255,
    blue: Number.parseInt(expanded.slice(4, 6), 16) / 255,
    alpha: expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1
  };
}

function composite(foreground, background) {
  const alpha = foreground.alpha + background.alpha * (1 - foreground.alpha);

  return {
    red:
      (foreground.red * foreground.alpha +
        background.red * background.alpha * (1 - foreground.alpha)) /
      alpha,
    green:
      (foreground.green * foreground.alpha +
        background.green * background.alpha * (1 - foreground.alpha)) /
      alpha,
    blue:
      (foreground.blue * foreground.alpha +
        background.blue * background.alpha * (1 - foreground.alpha)) /
      alpha,
    alpha
  };
}

function relativeLuminance(color) {
  const linearize = (channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

  return (
    0.2126 * linearize(color.red) +
    0.7152 * linearize(color.green) +
    0.0722 * linearize(color.blue)
  );
}

function contrastRatio(foreground, background) {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

function compositeColor(colors, key, underlayKey, themeLabel) {
  const color = parseHex(colors[key], key, themeLabel);
  if (color.alpha === 1) return color;

  const underlay = parseHex(colors[underlayKey], underlayKey, themeLabel);
  if (underlay.alpha !== 1) {
    throw new Error(`${themeLabel}: ${underlayKey} must be opaque when used as an underlay`);
  }

  return composite(color, underlay);
}

function countRawKeys(source, key) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return source.match(new RegExp(`"${escapedKey}"\\s*:`, 'g'))?.length ?? 0;
}

const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
const contributedThemes = manifest.contributes?.themes ?? [];
const failures = [];
const contributedPaths = new Set();
let checkedPairs = 0;

for (const theme of contributedThemes) {
  const relativePath = theme.path.replace(/^\.\//, '');
  const absolutePath = path.join(projectRoot, relativePath);

  if (contributedPaths.has(relativePath)) {
    failures.push(`${theme.label}: duplicate manifest path ${theme.path}`);
    continue;
  }
  contributedPaths.add(relativePath);

  if (!fs.existsSync(absolutePath)) {
    failures.push(`${theme.label}: missing theme file ${theme.path}`);
    continue;
  }

  const source = fs.readFileSync(absolutePath, 'utf8');
  let themeDefinition;
  try {
    themeDefinition = JSON.parse(source);
  } catch (error) {
    failures.push(`${theme.label}: invalid JSON (${error.message})`);
    continue;
  }

  const colors = themeDefinition.colors ?? {};

  for (const contract of contrastPairs) {
    const hasBackground = Object.hasOwn(colors, contract.background);
    if (!hasBackground && !contract.required) continue;
    if (!hasBackground) {
      failures.push(`${theme.label}: ${contract.label} is missing ${contract.background}`);
      continue;
    }

    const foregroundKey = contract.foreground.find((key) => Object.hasOwn(colors, key));
    if (!foregroundKey) {
      failures.push(
        `${theme.label}: ${contract.label} is missing ${contract.foreground.join(' or ')}`
      );
      continue;
    }

    const underlayKey = Object.hasOwn(colors, contract.underlay)
      ? contract.underlay
      : 'editor.background';

    try {
      const background = compositeColor(colors, contract.background, underlayKey, theme.label);
      const foreground = composite(parseHex(colors[foregroundKey], foregroundKey, theme.label), background);
      const ratio = contrastRatio(foreground, background);
      checkedPairs += 1;

      if (ratio < MINIMUM_CONTRAST) {
        failures.push(
          `${theme.label}: ${contract.label} contrast ${ratio.toFixed(2)}:1 ` +
            `(${foregroundKey} ${colors[foregroundKey]} on ${contract.background} ${colors[contract.background]})`
        );
      }
    } catch (error) {
      failures.push(error.message);
    }

    for (const key of [foregroundKey, contract.background]) {
      const occurrences = countRawKeys(source, key);
      if (occurrences !== 1) {
        failures.push(`${theme.label}: expected one ${key} definition, found ${occurrences}`);
      }
    }
  }
}

const themeDirectory = path.join(projectRoot, 'themes');
const unregisteredThemes = fs
  .readdirSync(themeDirectory)
  .filter((file) => file.endsWith('.json'))
  .map((file) => path.join('themes', file))
  .filter((file) => !contributedPaths.has(file));

for (const theme of unregisteredThemes) {
  failures.push(`Unregistered theme file: ${theme}`);
}

if (failures.length > 0) {
  const visibleFailures = failures.slice(0, 30);
  console.error(`Theme contrast contract failed with ${failures.length} violation(s):`);
  for (const failure of visibleFailures) console.error(`- ${failure}`);
  if (failures.length > visibleFailures.length) {
    console.error(`- ...and ${failures.length - visibleFailures.length} more`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Theme contrast contract passed for ${contributedThemes.length} themes and ` +
      `${checkedPairs} color pairs at ${MINIMUM_CONTRAST}:1.`
  );
}
