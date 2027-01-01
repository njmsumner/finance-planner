import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--kill') || args.length > 1) {
  throw new Error('Usage: node scripts/list-vite-processes.mjs [--kill]');
}
const shouldKill = args.includes('--kill');

function getWindowsProcesses(killProcesses) {
  const script = String.raw`
$projectRoot = [System.IO.Path]::GetFullPath($env:FINANCE_PLANNER_ROOT).TrimEnd([char[]]@('\', '/'))
$projectPath = $projectRoot + '\'
$vitePattern = '(?i)(?:^|[\\/])vite(?:\.js)?(?:[\\/ ]|$)'
$processes = @(
  Get-CimInstance -ClassName Win32_Process |
    Where-Object {
      $commandLine = $_.CommandLine
      if ([string]::IsNullOrWhiteSpace($commandLine)) {
        return $false
      }

      $normalizedCommandLine = $commandLine.Replace('/', '\')
      $isProjectProcess = $normalizedCommandLine.IndexOf(
        $projectPath,
        [System.StringComparison]::OrdinalIgnoreCase
      ) -ge 0
      $isViteProcess = $commandLine -match $vitePattern
      $isBuildCommand = $commandLine -match '(?i)(?:^|\s)build(?:\s|$)'
      $isProjectProcess -and $isViteProcess -and -not $isBuildCommand
    } |
    Select-Object @{
      Name = 'ProcessId'
      Expression = { $_.ProcessId }
    }, @{
      Name = 'ParentProcessId'
      Expression = { $_.ParentProcessId }
    }, @{
      Name = 'CommandLine'
      Expression = { $_.CommandLine }
    }
)

if ($env:FINANCE_PLANNER_KILL -eq '1') {
  foreach ($viteProcess in $processes) {
    Stop-Process -Id $viteProcess.ProcessId -Force -ErrorAction Stop
  }
}

if ($processes.Count -eq 0) {
  '[]'
} else {
  ConvertTo-Json -InputObject $processes -Compress
}
`;

  const output = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    encoding: 'utf8',
    env: {
      ...process.env,
      FINANCE_PLANNER_KILL: killProcesses ? '1' : '0',
      FINANCE_PLANNER_ROOT: projectRoot,
    },
  }).trim();

  return output ? JSON.parse(output) : [];
}

function getUnixProcesses(killProcesses) {
  const output = execFileSync('ps', ['-eo', 'pid=,ppid=,args='], { encoding: 'utf8' });
  const projectPath = `${projectRoot}${path.sep}`;

  const processes = output.split('\n').flatMap((line) => {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/);
    if (!match) return [];

    const [, processId, parentProcessId, commandLine] = match;
    const belongsToProject = commandLine.includes(projectPath);
    const isViteProcess = /(?:^|[/\\])vite(?:\.js)?(?:[/\\\s]|$)/i.test(commandLine);
    const isBuildCommand = /(?:^|\s)build(?:\s|$)/i.test(commandLine);
    if (!belongsToProject || !isViteProcess || isBuildCommand) return [];

    return [{ ProcessId: Number(processId), ParentProcessId: Number(parentProcessId), CommandLine: commandLine }];
  });

  if (killProcesses) {
    for (const viteProcess of processes) {
      process.kill(viteProcess.ProcessId, 'SIGTERM');
    }
  }

  return processes;
}

const processes = process.platform === 'win32' ? getWindowsProcesses(shouldKill) : getUnixProcesses(shouldKill);
const matchingProcesses = Array.isArray(processes) ? processes : [processes];

if (matchingProcesses.length === 0) {
  console.log(`No running Vite server processes found for ${projectRoot}.`);
} else {
  const action = shouldKill ? 'Stopped' : 'Running';
  console.log(`${action} Vite server processes for ${projectRoot}:`);
  for (const viteProcess of matchingProcesses) {
    console.log(
      `${shouldKill ? 'Stopped' : 'PID'} ${viteProcess.ProcessId}${shouldKill ? '' : ` (parent ${viteProcess.ParentProcessId})`}`,
    );
    console.log(`  ${viteProcess.CommandLine}`);
  }
}
