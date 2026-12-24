// Draws the name from the past year on GitHub: one line per day.
// Run by .github/workflows/banner.yml. Needs GITHUB_TOKEN and GITHUB_REPOSITORY_OWNER.
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// ZAYNIDDIN in Archivo Black, extra condensed (SIL Open Font License), as one shape: 846 wide, from y 6 to 168.
// GitHub shows pictures without web fonts, so the letters cannot be text.
const LETTERS = 'M0 168V151.3L43.4 43.2H3.4V6H92.8V22.7L49.4 130.8H93.9V168ZM97 168 125.9 6H179.9L208.8 168H168.1L165.2 144.2H139.4L136.7 168ZM143.8 108.4H160.9L156.5 72.2Q156.3 70 156 66.5Q155.7 63 155.2 58.6Q154.8 54.3 154.3 49.9Q153.8 45.6 153.3 42H151.4Q151 46.5 150.5 52Q150 57.6 149.4 62.9Q148.9 68.2 148.3 72.2ZM240.2 168V106.3L205.9 6H245.7L259.2 60.2H260.5L275 6H312.6L278.8 106.3V168ZM318.7 168V6H355.8L368.7 54.7Q369.3 57.3 370.1 59.9Q370.8 62.5 371.5 65.5Q372.3 68.4 372.9 71.7H374Q374 67.5 374 63.2Q374 59 374 54.7V6H411.1V168H373.8L361.1 119Q359.8 114.3 358.8 109.4Q357.7 104.4 356.7 99.7H355.6Q355.6 104.4 355.6 109.4Q355.6 114.3 355.6 119V168ZM428 168V6H466.6V168ZM483.4 168V6H531.1Q548.8 6 558.5 14.6Q568.2 23.2 572.1 40.8Q576 58.5 576 86.3Q576 113.8 571.9 132Q567.8 150.1 557.9 159.1Q548 168 530.3 168ZM522 130.8H527.9Q531.1 130.8 533 129.3Q534.9 127.7 535.6 124.3Q536.4 120.9 536.6 115.6Q536.8 110.3 536.8 103V74.5Q536.8 67 536.6 61.2Q536.4 55.4 535.6 51.4Q534.9 47.4 533 45.3Q531.1 43.2 527.9 43.2H522ZM590.8 168V6H638.5Q656.2 6 665.9 14.6Q675.6 23.2 679.5 40.8Q683.4 58.5 683.4 86.3Q683.4 113.8 679.3 132Q675.2 150.1 665.2 159.1Q655.3 168 637.6 168ZM629.4 130.8H635.3Q638.5 130.8 640.4 129.3Q642.3 127.7 643 124.3Q643.7 120.9 643.9 115.6Q644.1 110.3 644.1 103V74.5Q644.1 67 643.9 61.2Q643.7 55.4 643 51.4Q642.3 47.4 640.4 45.3Q638.5 43.2 635.3 43.2H629.4ZM698.1 168V6H736.7V168ZM753.6 168V6H790.7L803.6 54.7Q804.2 57.3 805 59.9Q805.7 62.5 806.5 65.5Q807.2 68.4 807.8 71.7H808.9Q808.9 67.5 808.9 63.2Q808.9 59 808.9 54.7V6H846V168H808.7L796 119Q794.7 114.3 793.7 109.4Q792.6 104.4 791.6 99.7H790.5Q790.5 104.4 790.5 109.4Q790.5 114.3 790.5 119V168Z';
const WIDTH = 846;

// Colors for days with at least 0, 1, 10, 30, 100 and 200 contributions.
const STEPS = [0, 1, 10, 30, 100, 200];
export const themes = {
    dark: { lines: ['#6b7480', '#a35a35', '#d9652f', '#ff7a3d', '#ffa36b', '#ffe0c7'], text: '#9198a1' },
    light: { lines: ['#6e7781', '#c9713f', '#d9581c', '#bf430d', '#942f06', '#5f1c00'], text: '#59636e' },
};

const round = n => Math.round(n * 10) / 10;

export function draw(days, theme) {
    const step = WIDTH / days.length;
    const busiest = Math.max(1, ...days.map(day => day.contributionCount));
    const letters = STEPS.map(() => '');
    const tails = STEPS.map(() => '');
    let months = '';

    days.forEach(({ date, contributionCount: count }, i) => {
        const x = round(i * step + step / 2);
        const level = STEPS.findLastIndex(min => count >= min);
        letters[level] += `M${x} 0V172`;
        if (count)
            tails[level] += `M${x} 180V${round(182 + 92 * (count / busiest) ** 0.6)}`;
        if (date.endsWith('-01') && i * step <= WIDTH - 31) {
            const name = new Date(date).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
            months += `<text x="${round(i * step)}" y="298">${name}</text>`;
        }
    });

    const paths = lines => lines
        .map((d, i) => d && `<path d="${d}" stroke="${theme.lines[i]}"/>`)
        .join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} 304" width="${WIDTH}" height="304">
<style>
.tails{animation:drop 1.4s cubic-bezier(.2,.8,.2,1);transform-origin:0 180px}
@keyframes drop{from{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){.tails{animation:none}}
</style>
<clipPath id="name"><path d="${LETTERS}"/></clipPath>
<g clip-path="url(#name)" stroke-width="1.7">${paths(letters)}</g>
<g class="tails" stroke-width="1.7">${paths(tails)}</g>
<g fill="${theme.text}" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" font-size="13">${months}</g>
</svg>
`;
}

async function getDays(login, token) {
    const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
    const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables: { login } }),
    });
    const { data, errors } = await response.json();
    if (!data?.user)
        throw new Error(`GitHub answered ${response.status}: ${JSON.stringify(errors)}`);
    const calendar = data.user.contributionsCollection.contributionCalendar;
    console.log(`${calendar.totalContributions} contributions`);
    return calendar.weeks.flatMap(week => week.contributionDays);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const days = await getDays(process.env.GITHUB_REPOSITORY_OWNER, process.env.GITHUB_TOKEN);
    await mkdir('dist', { recursive: true });
    for (const [name, theme] of Object.entries(themes))
        await writeFile(`dist/name-${name}.svg`, draw(days, theme));
}
