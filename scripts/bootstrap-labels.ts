import { execFileSync } from 'node:child_process';

const labels = [
  ['ai-feature','a2d2e8','AI feature or bug pipeline'],
  ['needs-clarification','d93f0b','Issue needs clarification'],
  ['design-ready','1d76db','Architecture design complete'],
  ['in-development','fbca04','Developer is implementing'],
  ['pr-open','5319e7','Pull request open'],
  ['changes-requested','b60205','Reviewer requested changes'],
  ['merged-to-preview','0e8a16','Merged into preview'],
  ['deployed-in-preview','006b75','Deployed to preview'],
  ['user-approved','2cbe4e','User approved production'],
  ['user-rejected','d93f0b','User rejected production'],
  ['reverted','e4e669','Change reverted'],
  ['deployed-in-production','0052cc','Deployed to production'],
  ['needs-human','b60205','Human intervention required']
] as const;

for (const [name, color, description] of labels) {
  execFileSync('gh', ['label','create',name,'--color',color,'--description',description,'--force'], { stdio: 'inherit' });
}
