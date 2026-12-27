import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const moduleName = process.argv[2];

if (!moduleName) {
    throw new Error('Module name is required');
}

const modulePath = join('src', 'modules', moduleName);

const directories = [
    'types',
    'tests',
    'services',
    'repositories',
    'models',
    'dto',
    'controllers',
];

await mkdir(modulePath, { recursive: true });

for (const directory of directories) {
    await mkdir(join(modulePath, directory), { recursive: true });
}

const className = moduleName
    .split('-')
    .map(part => part[0]!.toUpperCase() + part.slice(1))
    .join('');

const moduleContent = `import { Module } from '@nestjs/common';

@Module({
    imports: [],
    controllers: [],
    providers: [],
    exports: [],
})
export class ${className}Module {}
`;

await writeFile(
    join(modulePath, `${moduleName}.module.ts`),
    moduleContent,
);

console.log(`Module "${moduleName}" created successfully.`);