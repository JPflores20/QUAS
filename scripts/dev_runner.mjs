/**
 * ==============================================================================
 * PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
 * CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
 * SISTEMA: QUAS Lab — Control Estadístico y Calidad de Procesos Cerveceros
 * Queda prohibida la remoción o alteración de esta firma sin la clave autorizada.
 * ==============================================================================
 *
 * dev_runner.mjs
 * [ES] Arranca simultáneamente Backend (:5050) y Frontend Vite (:5173) desde raíz.
 * [EN] Zero-dependency concurrent dev runner for Backend & Frontend Vite servers.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root_dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const services = [
  {
    label: 'BACKEND',
    cwd: path.join(root_dir, 'backend'),
    args: ['--watch', 'src/server.js']
  },
  {
    label: 'FRONTEND',
    cwd: path.join(root_dir, 'frontend'),
    args: ['node_modules/vite/bin/vite.js']
  }
];

const children = services.map((service) => {
  const child = spawn(process.execPath, service.args, {
    cwd: service.cwd,
    stdio: 'inherit'
  });
  child.on('exit', (code, signal) => {
    if (signal !== 'SIGINT' && signal !== 'SIGTERM' && code && code !== 0) {
      console.error(`[${service.label}] terminó con código ${code}.`);
    }
  });
  return child;
});

function shutdown_all(signal_name) {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal_name);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown_all('SIGINT'));
process.on('SIGTERM', () => shutdown_all('SIGTERM'));
