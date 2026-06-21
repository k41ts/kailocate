const fs = require('fs');
const path = require('path');

const files = [
  'src/screens/RegisterScreen.tsx',
  'src/screens/LoginScreen.tsx',
  'src/screens/HomeMapScreen.tsx',
  'src/screens/FriendsScreen.tsx',
  'src/navigation/MainTabs.tsx',
  'src/navigation/AppNavigator.tsx',
  'src/navigation/AuthStack.tsx',
  'src/components/LoadingScreen.tsx',
  'src/components/LastSeenBadge.tsx',
  'src/components/InputField.tsx',
  'src/components/GradientButton.tsx',
  'src/components/FriendMarker.tsx',
  'src/components/FriendCard.tsx',
  'src/components/BatteryIndicator.tsx'
];

function refactorFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (!content.includes('import Colors from')) {
    console.log(`Skipping ${filePath}: no static Colors import found.`);
    return;
  }

  // Replace import
  content = content.replace(
    /import Colors from '[^']+';/,
    `import { useTheme } from '../context/ThemeContext';\nimport { ThemeColors } from '../constants/colors';`
  );

  // Replace StyleSheet.create
  if (content.includes('const styles = StyleSheet.create({')) {
    content = content.replace(
      /const styles = StyleSheet\.create\(\{([\s\S]*)\}\);/g,
      `function getStyles(colors: ThemeColors) {\n  return StyleSheet.create({$1});\n}`
    );
  }

  // Inject hook inside component
  // Find component function definition
  const functionRegex = /(export default function [a-zA-Z0-9_]+\([^)]*\)\s*\{|export default \([^)]*\)\s*=>\s*\{|export default function\([^)]*\)\s*\{|export const [a-zA-Z0-9_]+ = \([^)]*\)\s*=>\s*\{|function [a-zA-Z0-9_]+\([^)]*\)\s*\{)/;
  
  if (functionRegex.test(content)) {
    const match = content.match(functionRegex)[0];
    const hookInjection = `\n  const { colors, isDark } = useTheme();\n  const styles = getStyles(colors);`;
    content = content.replace(match, match + hookInjection);
  } else {
    console.log(`Could not find component signature in ${filePath}`);
  }

  // Replace Colors. with colors.
  content = content.replace(/Colors\./g, 'colors.');

  // For HomeMapScreen, add map style switching
  if (filePath.includes('HomeMapScreen')) {
    if (content.includes('import { darkMapStyle')) {
      content = content.replace(
        /import \{ darkMapStyle \} from '\.\.\/constants\/theme';/,
        `import { darkMapStyle, lightMapStyle } from '../constants/theme';`
      );
      content = content.replace(
        /customMapStyle=\{darkMapStyle\}/,
        `customMapStyle={isDark ? darkMapStyle : lightMapStyle}`
      );
    }
  }

  // Fix path issues depending on depth
  const depth = filePath.split('/').length - 1;
  const prefix = depth === 2 ? '../' : '../../'; // simple heuristic
  // Actually, we replaced it with '../' hardcoded above. Let's fix it based on depth.
  if (depth > 2) {
      // e.g. src/components/subdir/File.tsx (none here)
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Refactored ${filePath}`);
}

files.forEach(file => {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    refactorFile(fullPath);
  } else {
    console.log(`File not found: ${fullPath}`);
  }
});
