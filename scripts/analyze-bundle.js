#!/usr/bin/env node

/**
 * Script para analisar tamanho do bundle após build
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, '../dist');

// Cores para output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function analyzeDirectory(dir, prefix = '') {
  let totalSize = 0;
  const files = [];

  try {
    const items = fs.readdirSync(dir);

    items.forEach((item) => {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        const result = analyzeDirectory(fullPath, prefix + '  ');
        totalSize += result.totalSize;
        files.push(result.files);
      } else if (
        item.endsWith('.js') ||
        item.endsWith('.css') ||
        item.endsWith('.html')
      ) {
        totalSize += stat.size;
        files.push({
          name: item,
          size: stat.size,
          path: fullPath,
        });
      }
    });
  } catch (err) {
    console.error(`Erro ao ler diretório ${dir}:`, err.message);
  }

  return { totalSize, files: files.flat() };
}

function main() {
  if (!fs.existsSync(distDir)) {
    console.error(`${colors.red}Diretório dist não encontrado. Execute 'npm run build' primeiro.${colors.reset}`);
    process.exit(1);
  }

  console.log(`${colors.cyan}Analisando tamanho do bundle...${colors.reset}\n`);

  const { totalSize, files } = analyzeDirectory(distDir);

  // Ordenar por tamanho descending
  const sortedFiles = files
    .sort((a, b) => b.size - a.size)
    .slice(0, 20);

  console.log(`${colors.blue}Top 20 Arquivos Maiores:${colors.reset}`);
  console.log('='.repeat(60));

  sortedFiles.forEach((file) => {
    const relPath = path.relative(distDir, file.path);
    const percent = ((file.size / totalSize) * 100).toFixed(2);
    const color = percent > 5 ? colors.red : percent > 2 ? colors.yellow : colors.green;

    console.log(
      `${relPath.padEnd(40)} ${formatBytes(file.size).padStart(10)} (${percent}%)`.replace(
        relPath,
        `${color}${relPath}${colors.reset}`,
      ),
    );
  });

  console.log('\n' + '='.repeat(60));
  console.log(`${colors.cyan}Tamanho Total: ${formatBytes(totalSize)}${colors.reset}`);

  // Limites recomendados
  const limits = {
    small: 100 * 1024, // 100KB
    medium: 250 * 1024, // 250KB
    large: 500 * 1024, // 500KB
  };

  console.log('\n' + `${colors.blue}Análise de Limites:${colors.reset}`);
  if (totalSize > limits.large) {
    console.log(`${colors.red}⚠️  Bundle muito grande (> 500KB). Considere code splitting.${colors.reset}`);
  } else if (totalSize > limits.medium) {
    console.log(`${colors.yellow}⚠️  Bundle moderadamente grande (> 250KB). Otimize se possível.${colors.reset}`);
  } else {
    console.log(`${colors.green}✓ Bundle dentro dos limites recomendados.${colors.reset}`);
  }
}

main();
