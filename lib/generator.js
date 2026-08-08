const fs = require('fs-extra');
const path = require('path');
const { spawnSync } = require('child_process');

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited with code ${result.status}`);
}

const logger = {
  stage(number, message) {
    console.log(`\n\x1b[36m[${number}]\x1b[0m \x1b[1m${message}\x1b[0m`);
  },
  detail(message) {
    console.log(`    \x1b[90m${message}\x1b[0m`);
  },
  success(message) {
    console.log(`    \x1b[32m✓\x1b[0m ${message}`);
  },
};

function write(root, relativePath, contents) {
  const destination = path.join(root, relativePath);
  fs.ensureDirSync(path.dirname(destination));
  fs.writeFileSync(destination, `${contents.trimStart()}\n`);
}

function json(root, relativePath, value) {
  write(root, relativePath, `${JSON.stringify(value, null, 2)}\n`);
}

function sourceFiles(features) {
  const nativewindImport = features.nativewind ? "import '../../global.css';\n" : '';
  const queryProvider = features.query
    ? "import { QueryProvider } from '@/core/providers/QueryProvider';\n"
    : '';
  const networkProvider = features.netinfo
    ? "import { NetworkProvider } from '@/core/network/NetworkProvider';\n"
    : '';
  const appProvider = "import { AppProvider } from '@/core/providers/AppProvider';\n";
  const open = `${features.query ? '<QueryProvider>' : ''}${features.netinfo ? '<NetworkProvider>' : ''}<AppProvider>`;
  const close = `</AppProvider>${features.netinfo ? '</NetworkProvider>' : ''}${features.query ? '</QueryProvider>' : ''}`;
  const files = {
    'src/app/_layout.tsx': `${nativewindImport}${queryProvider}${networkProvider}${appProvider}import { Stack } from 'expo-router';

export default function RootLayout() {
  return (${open}<Stack screenOptions={{ headerShown: false }} />${close});
}
`,
    'src/app/index.tsx': "export { default } from '@/features/home/screens/HomeScreen';\n",
    'src/app/(auth)/login.tsx': "export { default } from '@/features/auth/screens/LoginScreen';\n",
    'src/core/api/client.ts': `import axios from 'axios';
import { ENV } from '@/core/config/env';

export const api = axios.create({ baseURL: ENV.BASE_URL, timeout: 10_000 });
`,
    'src/core/api/interceptors.ts': `import { api } from './client';

api.interceptors.request.use((config) => config);
api.interceptors.response.use((response) => response, (error) => Promise.reject(error));
`,
    'src/core/api/endpoints.ts': "export const ENDPOINTS = { login: '/auth/login', profile: '/me' } as const;\n",
    'src/core/config/env.ts': "export const ENV = { BASE_URL: process.env.EXPO_PUBLIC_BASE_URL ?? '' } as const;\n",
    'src/core/config/constants.ts': "export const APP_NAME = 'Expo Feature App';\n",
    'src/core/providers/AppProvider.tsx': "import { type PropsWithChildren } from 'react';\nexport function AppProvider({ children }: PropsWithChildren) { return <>{children}</>; }\n",
    'src/core/storage/asyncStorage.ts': `import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  setItem: (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)),
  async getItem<T>(key: string): Promise<T | null> { const value = await AsyncStorage.getItem(key); return value ? JSON.parse(value) as T : null; },
  removeItem: (key: string) => AsyncStorage.removeItem(key),
  clear: () => AsyncStorage.clear(),
};
`,
    'src/features/home/screens/HomeScreen.tsx': `import { Link } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  return <SafeAreaView style={styles.safe}><View style={styles.content}><Text style={styles.title}>Expo Feature App</Text><Text style={styles.copy}>Your feature-based foundation is ready.</Text><Link href="/(auth)/login" style={styles.link}>Open login example</Link></View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#fff' }, content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }, title: { fontSize: 24, fontWeight: '700' }, copy: { color: '#4b5563', textAlign: 'center' }, link: { color: '#2563eb' } });
`,
    'src/features/auth/screens/LoginScreen.tsx': `import { router } from 'expo-router';
import { Button, SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function LoginScreen() {
  return <SafeAreaView style={styles.safe}><View style={styles.content}><Text style={styles.title}>Login</Text><Text style={styles.copy}>Replace this starter screen with your authentication flow.</Text><Button title="Continue" onPress={() => router.replace('/')} /></View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#fff' }, content: { flex: 1, justifyContent: 'center', gap: 16, padding: 24 }, title: { fontSize: 24, fontWeight: '700' }, copy: { color: '#4b5563' } });
`,
    'src/shared/components/Button/Button.tsx': `import { Pressable, Text, type PressableProps } from 'react-native';
export function AppButton({ title, ...props }: PressableProps & { title: string }) { return <Pressable style={{ borderRadius: 8, backgroundColor: '#2563eb', padding: 12 }} {...props}><Text style={{ color: '#fff', fontWeight: '600', textAlign: 'center' }}>{title}</Text></Pressable>; }
`,
    'src/shared/components/Input/Input.tsx': "export { TextInput as AppInput } from 'react-native';\n",
    'src/shared/components/Loader/Loader.tsx': "export { ActivityIndicator as Loader } from 'react-native';\n",
    'src/shared/components/EmptyState/EmptyState.tsx': "import { Text } from 'react-native';\nexport function EmptyState({ message }: { message: string }) { return <Text>{message}</Text>; }\n",
    'src/shared/utils/cn.ts': "import { clsx, type ClassValue } from 'clsx';\nimport { twMerge } from 'tailwind-merge';\nexport const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));\n",
    'src/constants/index.ts': "export * from '@/core/config/constants';\n",
    'src/theme/index.ts': "export const colors = { primary: '#2563eb' } as const;\n",
    'src/utils/index.ts': "export { cn } from '@/shared/utils/cn';\n",
    'src/features/auth/components/.gitkeep': '', 'src/features/auth/hooks/.gitkeep': '', 'src/features/auth/services/.gitkeep': '', 'src/features/auth/schema/.gitkeep': '', 'src/features/auth/types/.gitkeep': '',
    'src/features/home/components/.gitkeep': '', 'src/features/home/hooks/.gitkeep': '', 'src/features/home/services/.gitkeep': '', 'src/features/home/types/.gitkeep': '',
    'src/shared/hooks/.gitkeep': '', 'src/shared/icons/.gitkeep': '', 'src/shared/types/.gitkeep': '',
  };
  if (features.zustand) {
    files['src/store/authStore.ts'] = "import { create } from 'zustand';\ntype AuthState = { token: string | null; setToken: (token: string | null) => void };\nexport const useAuthStore = create<AuthState>((set) => ({ token: null, setToken: (token) => set({ token }) }));\n";
    files['src/store/appStore.ts'] = "import { create } from 'zustand';\nexport const useAppStore = create<{ isReady: boolean; setReady: (isReady: boolean) => void }>((set) => ({ isReady: false, setReady: (isReady) => set({ isReady }) }));\n";
    files['src/store/themeStore.ts'] = "import { create } from 'zustand';\nexport const useThemeStore = create<{ mode: 'light' | 'dark'; toggle: () => void }>((set) => ({ mode: 'light', toggle: () => set((state) => ({ mode: state.mode === 'light' ? 'dark' : 'light' })) }));\n";
  }
  if (features.reactHookForm) {
    files['src/features/auth/components/LoginForm.tsx'] = `import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Button, Text, TextInput, View } from 'react-native';
import { z } from 'zod';

const loginSchema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(6, 'Use at least 6 characters') });
type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm({ onSubmit }: { onSubmit: (values: LoginValues) => void }) {
  const { control, handleSubmit, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
  return <View style={{ gap: 12 }}>
    <Controller control={control} name="email" rules={{ required: 'Email is required' }} render={({ field: { onBlur, onChange, value } }) => <TextInput accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" onBlur={onBlur} onChangeText={onChange} placeholder="Email" style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12 }} value={value} />} />
    {errors.email && <Text style={{ color: '#dc2626' }}>{errors.email.message}</Text>}
    <Controller control={control} name="password" rules={{ required: 'Password is required' }} render={({ field: { onBlur, onChange, value } }) => <TextInput accessibilityLabel="Password" autoComplete="current-password" onBlur={onBlur} onChangeText={onChange} placeholder="Password" secureTextEntry style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12 }} value={value} />} />
    {errors.password && <Text style={{ color: '#dc2626' }}>{errors.password.message}</Text>}
    <Button title="Sign in" onPress={handleSubmit(onSubmit)} />
  </View>;
}
`;
    files['src/features/auth/screens/LoginScreen.tsx'] = `import { router } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginScreen() {
  return <SafeAreaView style={styles.safe}><View style={styles.content}><Text style={styles.title}>Login</Text><Text style={styles.copy}>A React Hook Form starter is ready to connect to your API.</Text><LoginForm onSubmit={() => router.replace('/')} /></View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#fff' }, content: { flex: 1, justifyContent: 'center', gap: 16, padding: 24 }, title: { fontSize: 24, fontWeight: '700' }, copy: { color: '#4b5563' } });
`;
  }
  if (features.formik) {
    files['src/features/auth/components/LoginForm.tsx'] = `import { Formik } from 'formik';
import * as Yup from 'yup';
import { Button, Text, TextInput, View } from 'react-native';

type LoginValues = { email: string; password: string };
const validationSchema = Yup.object({ email: Yup.string().email('Enter a valid email').required('Email is required'), password: Yup.string().min(6, 'Use at least 6 characters').required('Password is required') });

export function LoginForm({ onSubmit }: { onSubmit: (values: LoginValues) => void }) {
  return <Formik<LoginValues> initialValues={{ email: '', password: '' }} validationSchema={validationSchema} onSubmit={onSubmit}>{({ values, errors, touched, handleBlur, handleChange, handleSubmit }) => <View style={{ gap: 12 }}>
    <TextInput accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" onBlur={handleBlur('email')} onChangeText={handleChange('email')} placeholder="Email" style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12 }} value={values.email} />
    {touched.email && errors.email && <Text style={{ color: '#dc2626' }}>{errors.email}</Text>}
    <TextInput accessibilityLabel="Password" autoComplete="current-password" onBlur={handleBlur('password')} onChangeText={handleChange('password')} placeholder="Password" secureTextEntry style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12 }} value={values.password} />
    {touched.password && errors.password && <Text style={{ color: '#dc2626' }}>{errors.password}</Text>}
    <Button title="Sign in" onPress={() => handleSubmit()} />
  </View>}</Formik>;
}
`;
    files['src/features/auth/screens/LoginScreen.tsx'] = `import { router } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginScreen() {
  return <SafeAreaView style={styles.safe}><View style={styles.content}><Text style={styles.title}>Login</Text><Text style={styles.copy}>A Formik + Yup starter is ready to connect to your API.</Text><LoginForm onSubmit={() => router.replace('/')} /></View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#fff' }, content: { flex: 1, justifyContent: 'center', gap: 16, padding: 24 }, title: { fontSize: 24, fontWeight: '700' }, copy: { color: '#4b5563' } });
`;
  }
  if (features.query) {
    files['src/core/query/queryClient.ts'] = "import { QueryClient } from '@tanstack/react-query';\nexport const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 2, staleTime: 30_000 } } });\n";
    files['src/core/query/queryKeys.ts'] = "export const queryKeys = { auth: ['auth'] as const, profile: ['profile'] as const };\n";
    files['src/core/providers/QueryProvider.tsx'] = "import { QueryClientProvider } from '@tanstack/react-query';\nimport { type PropsWithChildren } from 'react';\nimport { queryClient } from '@/core/query/queryClient';\nexport function QueryProvider({ children }: PropsWithChildren) { return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>; }\n";
  }
  if (features.svg) files['src/types/svg.d.ts'] = "declare module '*.svg' { import { SvgProps } from 'react-native-svg'; import React from 'react'; const content: React.FC<SvgProps>; export default content; }\n";
  if (features.secureStore) files['src/core/storage/secureStorage.ts'] = "import * as SecureStore from 'expo-secure-store';\nexport const secureStorage = { setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value), getItem: (key: string) => SecureStore.getItemAsync(key), removeItem: (key: string) => SecureStore.deleteItemAsync(key) };\n";
  if (features.haptics) files['src/shared/hooks/useHaptics.ts'] = "import * as Haptics from 'expo-haptics';\nexport const useHaptics = () => ({ success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error), warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning), selection: () => Haptics.selectionAsync() });\n";
  if (features.netinfo) {
    files['src/core/network/NetworkProvider.tsx'] = "import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';\nimport { createContext, useEffect, useState, type PropsWithChildren } from 'react';\nimport { NoInternetModal } from '@/shared/components/NoInternetModal';\nexport const NetworkContext = createContext({ isConnected: true, retry: async () => {} });\nexport function NetworkProvider({ children }: PropsWithChildren) { const [isConnected, setConnected] = useState(true); const retry = async () => { const state = await NetInfo.fetch(); setConnected(Boolean(state.isConnected && state.isInternetReachable !== false)); }; useEffect(() => { const update = (state: NetInfoState) => setConnected(Boolean(state.isConnected && state.isInternetReachable !== false)); const unsubscribe = NetInfo.addEventListener(update); return unsubscribe; }, []); return <NetworkContext.Provider value={{ isConnected, retry }}>{children}<NoInternetModal visible={!isConnected} onRetry={retry} /></NetworkContext.Provider>; }\n";
    files['src/core/network/useNetwork.ts'] = "import { useContext } from 'react';\nimport { NetworkContext } from './NetworkProvider';\nexport const useNetwork = () => useContext(NetworkContext);\n";
    files['src/shared/components/NoInternetModal.tsx'] = "import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';\nexport function NoInternetModal({ visible, onRetry }: { visible: boolean; onRetry: () => void }) { return <Modal transparent visible={visible} animationType=\"fade\"><View style={styles.backdrop}><View style={styles.card}><Text style={styles.title}>You’re offline</Text><Text style={styles.copy}>Check your internet connection and try again.</Text><Pressable onPress={onRetry} style={styles.button}><Text style={styles.buttonText}>Retry</Text></Pressable></View></View></Modal>; }\nconst styles = StyleSheet.create({ backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#0006' }, card: { borderRadius: 16, padding: 24, backgroundColor: '#fff' }, title: { fontSize: 20, fontWeight: '700' }, copy: { marginTop: 8, color: '#4b5563' }, button: { marginTop: 20, borderRadius: 8, padding: 12, backgroundColor: '#2563eb' }, buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' } });\n";
  }
  return files;
}

function configureProject(root, projectName, features) {
  const packagePath = path.join(root, 'package.json');
  const packageJson = fs.readJsonSync(packagePath);
  packageJson.main = 'expo-router/entry';
  packageJson.scripts = { ...packageJson.scripts, start: 'expo start', android: 'expo start --android', ios: 'expo start --ios', web: 'expo start --web' };
  json(root, 'package.json', packageJson);
  const tsconfig = fs.existsSync(path.join(root, 'tsconfig.json')) ? fs.readJsonSync(path.join(root, 'tsconfig.json')) : { extends: 'expo/tsconfig.base' };
  tsconfig.compilerOptions = { ...tsconfig.compilerOptions, baseUrl: '.', paths: { ...(tsconfig.compilerOptions || {}).paths, '@/*': ['src/*'] } };
  json(root, 'tsconfig.json', tsconfig);
  write(root, '.env.development', 'EXPO_PUBLIC_BASE_URL=https://development.example.com');
  write(root, '.env.staging', 'EXPO_PUBLIC_BASE_URL=https://staging.example.com');
  write(root, '.env.production', 'EXPO_PUBLIC_BASE_URL=https://api.example.com');
  write(root, '.env', 'EXPO_PUBLIC_BASE_URL=https://development.example.com');
  write(root, 'prettier.config.cjs', `module.exports = {
  printWidth: 100,
  singleQuote: true,
  trailingComma: 'all',
  semi: true,
};`);
  const babelPreset = features.nativewind
    ? "[['babel-preset-expo', { jsxImportSource: 'nativewind', web: { unstable_transformImportMeta: true } }], 'nativewind/babel']"
    : "['babel-preset-expo']";
  write(root, 'babel.config.js', `module.exports = function (api) {
  api.cache(true);
  return {
    presets: ${babelPreset},
    plugins: [['module-resolver', { root: ['./'], alias: { '@': './src' } }]],
  };
};`);
  if (features.nativewind) {
    write(root, 'tailwind.config.js', "module.exports = { content: ['./src/**/*.{js,jsx,ts,tsx}'], presets: [require('nativewind/preset')], theme: { extend: {} }, plugins: [] };\n");
    write(root, 'global.css', '@tailwind base;\n@tailwind components;\n@tailwind utilities;');
    write(root, 'nativewind-env.d.ts', '/// <reference types="nativewind/types" />');
  }
  if (features.svg || features.nativewind) {
    const metro = `const { getDefaultConfig } = require('expo/metro-config');\n${features.nativewind ? "const { withNativeWind } = require('nativewind/metro');\n" : ''}const config = getDefaultConfig(__dirname);\n${features.svg ? "config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer/expo');\nconfig.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg');\nconfig.resolver.sourceExts.push('svg');\n" : ''}module.exports = ${features.nativewind ? 'withNativeWind(config, { input: \'./global.css\' });' : 'config;'}\n`;
    write(root, 'metro.config.js', metro);
  }
  for (const [relativePath, contents] of Object.entries(sourceFiles(features))) write(root, relativePath, contents);
  fs.removeSync(path.join(root, 'app'));
  fs.removeSync(path.join(root, 'components'));
}

function formatGeneratedProject(root, features) {
  logger.detail('Formatting generated source and configuration files.');
  const files = [
    'src/**/*.{ts,tsx}',
    'babel.config.js',
    'prettier.config.cjs',
    'tsconfig.json',
    'package.json',
  ];
  if (features.nativewind || features.svg) files.push('metro.config.js');
  if (features.nativewind) files.push('tailwind.config.js');
  run(
    'npx',
    ['prettier', '--write', ...files],
    root,
  );
}

async function createProject({ projectName, targetDir, features }) {
  if (fs.existsSync(targetDir)) throw new Error(`The directory ${targetDir} already exists.`);
  logger.stage('1/4', 'Create Expo application');
  logger.detail('Expo will now ask you to choose its available SDK and template options.');
  run('npx', ['create-expo-app', projectName], path.dirname(targetDir));
  logger.success('Expo application created.');
  const native = ['expo-router', 'react-native-safe-area-context', 'react-native-screens', 'expo-linking', 'expo-constants', '@react-native-async-storage/async-storage', 'axios', 'zustand', 'dayjs', 'clsx', 'tailwind-merge'];
  if (features.nativewind) native.push('react-native-reanimated');
  if (features.haptics) native.push('expo-haptics');
  if (features.netinfo) native.push('@react-native-community/netinfo');
  if (features.secureStore) native.push('expo-secure-store');
  if (features.svg) native.push('react-native-svg', 'react-native-svg-transformer');
  logger.stage('2/4', 'Install Expo and native dependencies');
  logger.detail(`Installing ${native.length} Expo-compatible package${native.length === 1 ? '' : 's'}.`);
  if (native.length) run('npx', ['expo', 'install', ...native], targetDir);
  logger.detail('Ensuring babel-preset-expo is available as a development dependency.');
  run('npx', ['expo', 'install', 'babel-preset-expo', '--dev'], targetDir);
  logger.success('Expo and native dependencies installed.');
  const npmPackages = ['babel-plugin-module-resolver'];
  if (features.nativewind) npmPackages.push('nativewind@^4.1.23');
  if (features.query) npmPackages.push('@tanstack/react-query');
  if (features.reactHookForm) npmPackages.push('react-hook-form', 'zod', '@hookform/resolvers');
  if (features.formik) npmPackages.push('formik', 'yup');
  logger.stage('3/4', 'Install JavaScript dependencies');
  logger.detail(`Installing ${npmPackages.join(', ')}.`);
  run('npm', ['install', ...npmPackages], targetDir);
  logger.detail('Installing Prettier for consistently formatted generated files.');
  run('npm', ['install', '--save-dev', 'prettier'], targetDir);
  if (features.nativewind) {
    logger.detail('Installing NativeWind v4 Tailwind tooling.');
    run('npm', ['install', '--save-dev', 'tailwindcss@^3.4.17'], targetDir);
  }
  logger.success('JavaScript dependencies installed.');
  logger.stage('4/4', 'Generate application architecture');
  logger.detail('Writing routes, features, providers, stores, aliases, and selected integration configuration.');
  configureProject(targetDir, projectName, features);
  formatGeneratedProject(targetDir, features);
  logger.success('Feature-based Expo architecture generated and formatted.');
  console.log(`\n\x1b[32m✓ Project ready\x1b[0m\n\n  cd ${projectName}\n  npx expo start\n`);
}

module.exports = { createProject, configureProject, formatGeneratedProject, sourceFiles };
