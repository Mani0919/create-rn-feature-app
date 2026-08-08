#!/usr/bin/env node

const path = require('path');
const inquirer = require('inquirer');
const { createProject } = require('../lib/generator');

const FEATURE_QUESTIONS = [
  ['nativewind', 'Install NativeWind?', true],
  ['query', 'Install TanStack Query?', true],
  ['zustand', 'Install Zustand?', true],
  ['haptics', 'Install Haptics?', true],
  ['svg', 'Install SVG Support?', true],
  ['netinfo', 'Install NetInfo?', true],
  ['secureStore', 'Install Secure Store?', true],
];

async function main() {
  const suppliedName = process.argv[2];
  const answers = await inquirer.prompt([
    ...(!suppliedName ? [{
      type: 'input', name: 'projectName', message: 'Project name:',
      validate: (value) => /^[a-zA-Z0-9][a-zA-Z0-9-_]*$/.test(value) || 'Use letters, numbers, hyphens, or underscores.',
    }] : []),
    ...FEATURE_QUESTIONS.map(([name, message, defaultValue]) => ({
      type: 'confirm', name, message, default: defaultValue,
    })),
    {
      type: 'list',
      name: 'formLibrary',
      message: 'Choose a form library:',
      choices: [
        { name: 'React Hook Form + Zod', value: 'reactHookForm' },
        { name: 'Formik + Yup', value: 'formik' },
      ],
      default: 'reactHookForm',
    },
  ]);

  const projectName = suppliedName || answers.projectName;
  await createProject({
    projectName,
    targetDir: path.resolve(process.cwd(), projectName),
    features: {
      ...answers,
      formik: answers.formLibrary === 'formik',
      reactHookForm: answers.formLibrary === 'reactHookForm',
    },
  });
}

main().catch((error) => {
  console.error(`\nUnable to create the project: ${error.message}`);
  process.exitCode = 1;
});
