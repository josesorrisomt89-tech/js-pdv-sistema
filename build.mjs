/// <reference types="node" />

import { exec } from 'child_process';
import { promisify } from 'util';
import * as esbuild from 'esbuild';
import { promises as fs } from 'fs';
import path from 'path';

// Promisify exec para uso com async/await
const execAsync = promisify(exec);

const outDir = 'dist';
const tscOutDir = 'tsc-out';

async function build() {
  console.log('🚀 Iniciando o processo de build para produção...');

  // 1. Limpar pastas de saída antigas
  console.log('🧹 Limpando pastas de saída...');
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.rm(tscOutDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  // 2. Compilar TypeScript com o compilador oficial (tsc) para gerar metadados.
  //    Esta é a etapa CRÍTICA. O tsc lê o tsconfig.json e gera o JS
  //    com as anotações que o Angular precisa para injeção de dependência.
  console.log('🧬 Compilando com tsc para gerar metadados do Angular...');
  try {
    const { stdout, stderr } = await execAsync(`npx tsc --outDir ${tscOutDir}`);
    if (stdout) console.log(stdout);
    if (stderr) console.error('Avisos do TSC:', stderr);
    console.log('✅ Compilação com tsc concluída com sucesso.');
  } catch (error) {
    console.error('❌ Erro fatal durante a compilação com tsc:', error);
    process.exit(1);
  }

  // 3. Empacotar o JavaScript compilado usando esbuild para otimização.
  //    O esbuild agora trabalha com o JS que já tem os metadados do Angular.
  console.log('📦 Empacotando com esbuild para otimização...');
  await esbuild.build({
    entryPoints: [path.join(tscOutDir, 'index.js')], // Ponto de entrada é o resultado do tsc
    bundle: true,
    outfile: path.join(outDir, 'main.js'),
    format: 'esm',
    minify: true,
    sourcemap: false,
    target: 'es2020',
  });
  console.log('✅ Empacotamento com esbuild concluído.');

  // 4. Limpar a pasta intermediária do tsc
  await fs.rm(tscOutDir, { recursive: true, force: true });

  // 5. Processar o index.html: remover importmap e injetar o script final
  console.log('📄 Processando index.html...');
  let indexHtml = await fs.readFile('index.html', 'utf-8');
  indexHtml = indexHtml.replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
  const scriptTag = '<script type="module" src="main.js"><\/script>';
  indexHtml = indexHtml.replace('</body>', `    ${scriptTag}\n  </body>`);
  await fs.writeFile(path.join(outDir, 'index.html'), indexHtml);
  console.log('✅ index.html processado e copiado.');
  
  console.log(`\n🎉 Build finalizado com sucesso! A aplicação está pronta na pasta "${outDir}".`);
}

build().catch((e) => {
  console.error(e);
  process.exit(1);
});
