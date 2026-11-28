import fs from 'fs';

const listHtml = fs.readFileSync('mojang-list.html', 'utf8');
const detailHtml = fs.readFileSync('mojang-detail.html', 'utf8');

console.log('=== LIST PAGE ===');
const h1Match = listHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
console.log('H1:', h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : 'None');

// Find JSON data if any (Next.js __NEXT_DATA__ or AEM data)
const jsonMatches = listHtml.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
if (jsonMatches) {
  console.log('Found __NEXT_DATA__');
}

// Find class names related to articles/grid
const gridDivs = listHtml.match(/<div[^>]*class="[^"]*(?:grid|tile|article-grid|cards|feed)[^"]*"[^>]*>/gi) || [];
console.log('Grid divs:', gridDivs.slice(0, 10));

// Find sample card markup
const card = listHtml.match(/<div[^>]*class="[^"]*(?:card|tile|item)[^"]*"[\s\S]*?<\/div>/i);
// Or search for links to articles
const articleLinks = listHtml.match(/<a[^>]*href="\/ru-ru\/article\/[^"]*"[^>]*>[\s\S]*?<\/a>/gi) || [];
console.log('Article links found:', articleLinks.length);
if (articleLinks.length > 0) {
  console.log('Sample article link container:', articleLinks[0].slice(0, 500));
}

// Search for categories/filters
const catMatches = listHtml.match(/<button[^>]*class="[^"]*filter[^"]*"[^>]*>[\s\S]*?<\/button>/gi) ||
                   listHtml.match(/<li[^>]*class="[^"]*filter[^"]*"[^>]*>[\s\S]*?<\/li>/gi) || [];
console.log('Filter elements:', catMatches.slice(0, 8));

console.log('\n=== DETAIL PAGE ===');
const detailH1 = detailHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
console.log('Detail H1:', detailH1 ? detailH1[1].replace(/<[^>]+>/g, '').trim() : 'None');

// Find article header layout (category, author, date, cover)
const articleHeader = detailHtml.match(/<header[\s\S]*?<\/header>/i) || detailHtml.match(/<div[^>]*class="[^"]*header[^"]*"[\s\S]*?<\/div>/i);
if (articleHeader) {
  console.log('Article header snippet:', articleHeader[0].slice(0, 600));
}

// Find main article container / content
console.log('=== LIST MODULES SEARCH ===');
const mcRefs = listHtml.match(/data-mc-[a-z0-9_-]+="[^"]*"/gi) || [];
console.log('data-mc attributes in list:', [...new Set(mcRefs)].slice(0, 25));

const articleRefs = listHtml.match(/article[A-Za-z0-9_-]*/g) || [];
console.log('Article mentions in list:', [...new Set(articleRefs)].slice(0, 20));
