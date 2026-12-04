const fs = require('fs');
const path = require('path');

const GALLERY_DIR = path.join(__dirname, '..', 'images', 'gallery');
const DESCRIPTIONS_JSON = path.join(GALLERY_DIR, 'descriptions.json');
const INDEX_HTML = path.join(__dirname, '..', 'index.html');
const GALLERY_HTML = path.join(__dirname, '..', 'gallery.html');

// Lightweight zero-dependency dimension reader for PNG, JPEG, GIF, and WebP
function getImageDimensions(filePath) {
    try {
        const fd = fs.openSync(filePath, 'r');
        const buffer = Buffer.alloc(32768);
        const bytesRead = fs.readSync(fd, buffer, 0, 32768, 0);
        fs.closeSync(fd);

        if (bytesRead < 16) return null;

        // PNG
        if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
            return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
        }

        // GIF
        if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
            return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
        }

        // WebP
        if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
            const type = buffer.toString('ascii', 12, 16);
            if (type === 'VP8 ') {
                return {
                    width: buffer.readUInt16LE(26) & 0x3fff,
                    height: buffer.readUInt16LE(28) & 0x3fff
                };
            } else if (type === 'VP8L') {
                const b = buffer.readUInt32LE(21);
                return {
                    width: (b & 0x3fff) + 1,
                    height: ((b >> 14) & 0x3fff) + 1
                };
            } else if (type === 'VP8X') {
                return {
                    width: (buffer.readUInt32LE(24) & 0xffffff) + 1,
                    height: (buffer.readUInt32LE(27) & 0xffffff) + 1
                };
            }
        }

        // JPEG
        if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
            let offset = 2;
            while (offset < bytesRead) {
                if (buffer[offset] !== 0xFF) break;
                const marker = buffer[offset + 1];
                if ((marker >= 0xC0 && marker <= 0xC3) || (marker >= 0xC5 && marker <= 0xC7) || (marker >= 0xC9 && marker <= 0xCB) || (marker >= 0xCD && marker <= 0xCF)) {
                    return {
                        height: buffer.readUInt16BE(offset + 5),
                        width: buffer.readUInt16BE(offset + 7)
                    };
                }
                offset += 2 + buffer.readUInt16BE(offset + 2);
            }
        }
    } catch (err) {
        console.warn(`Could not read dimensions for ${filePath}:`, err.message);
    }
    return null;
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function detectCategory(baseName) {
    const lower = baseName.toLowerCase();
    if (lower.includes('bike')) return 'bike';
    if (lower.includes('office')) return 'office';
    if (lower.includes('pack')) return 'packing';
    return 'home';
}

function getCategoryLabel(cat) {
    switch (cat) {
        case 'bike': return 'Bike Transport';
        case 'office': return 'Office Shifting';
        case 'packing': return 'Packaging Service';
        case 'home':
        default: return 'House Shifting';
    }
}

// Neutral fallbacks: strictly no fabricated dates and no fabricated damage claims
function fallbackAlt(baseName, category) {
    switch (category) {
        case 'bike':
            return 'Two-wheeler secured with protective transit packaging for relocation';
        case 'office':
            return 'Office furniture and computer equipment prepared for corporate relocation';
        case 'packing':
            return 'Cartons and household goods packed with protective multilayer wrapping';
        case 'home':
        default:
            return 'Household goods and furniture packed for domestic shifting';
    }
}

function fallbackRoute(baseName) {
    const lower = baseName.toLowerCase();
    if (lower.includes('chennai') && lower.includes('bangl')) return 'Chennai → Bangalore';
    if (lower.includes('chennai') && lower.includes('delhi')) return 'Chennai → Delhi';
    if (lower.includes('chennai')) return 'Chennai Relocation';
    return '';
}

function fallbackDate(baseName) {
    // Only extract date if explicitly named in the file, e.g. mar-2026, 2026
    const m = baseName.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[-_ ]?(\d{4})/i);
    if (m) {
        const monthNames = {
            jan: 'January', feb: 'February', mar: 'March', apr: 'April',
            may: 'May', jun: 'June', jul: 'July', aug: 'August',
            sep: 'September', oct: 'October', nov: 'November', dec: 'December'
        };
        const month = monthNames[m[1].toLowerCase()] || m[1];
        return `${month} ${m[2]}`;
    }
    return '';
}

function fallbackSpecs(baseName, category) {
    switch (category) {
        case 'bike':
            return 'Two-wheeler intercity relocation packaging and transit protection.';
        case 'office':
            return 'Commercial furniture, workstations, and office materials shifting.';
        case 'packing':
            return 'Multilayer protective wrap and heavy-gauge carton packing.';
        case 'home':
        default:
            return 'Household goods packing and relocation transit service.';
    }
}

function buildGallery() {
    console.log('Scanning gallery directory:', GALLERY_DIR);

    if (!fs.existsSync(GALLERY_DIR)) {
        console.error('Gallery directory does not exist!');
        return;
    }

    // Load descriptions.json if present
    let descriptions = {};
    if (fs.existsSync(DESCRIPTIONS_JSON)) {
        try {
            descriptions = JSON.parse(fs.readFileSync(DESCRIPTIONS_JSON, 'utf8'));
            console.log(`Loaded ${Object.keys(descriptions).length} custom descriptions from descriptions.json.`);
        } catch (err) {
            console.warn('Failed to parse descriptions.json:', err.message);
        }
    }

    // Read and filter images
    const files = fs.readdirSync(GALLERY_DIR);
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

    const images = files
        .filter(file => validExtensions.includes(path.extname(file).toLowerCase()))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
        .map(file => {
            const ext = path.extname(file);
            const baseName = path.basename(file, ext);
            const fullPath = path.join(GALLERY_DIR, file);
            const dims = getImageDimensions(fullPath) || { width: 800, height: 600 };

            // Look up description by exact filename, or lowercase match
            const descKey = Object.keys(descriptions).find(k => k.toLowerCase() === file.toLowerCase());
            const entry = descKey ? descriptions[descKey] : null;

            const category = (entry && entry.category) ? entry.category : detectCategory(baseName);
            const title = (entry && entry.title) ? entry.title : baseName.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            const alt = (entry && entry.alt) ? entry.alt : fallbackAlt(baseName, category);
            const route = (entry && entry.route) ? entry.route : fallbackRoute(baseName);
            const date = (entry && entry.date) ? entry.date : fallbackDate(baseName);
            const specs = (entry && entry.specs) ? entry.specs : fallbackSpecs(baseName, category);

            return {
                name: file,
                category,
                title,
                alt,
                route,
                date,
                specs,
                width: dims.width,
                height: dims.height
            };
        });

    console.log(`Found ${images.length} gallery images.`);

    if (images.length === 0) {
        console.warn('No images found in gallery folder.');
        return;
    }

    // Card generator helper
    // Requirement 4: Skip loading="lazy" on the first 3 images (index 0, 1, 2); lazy-load the rest.
    function renderCard(img, index) {
        const isLazy = index >= 3;
        const lazyAttr = isLazy ? ' loading="lazy"' : '';
        const widthAttr = img.width ? ` width="${img.width}"` : '';
        const heightAttr = img.height ? ` height="${img.height}"` : '';
        const categoryLabel = getCategoryLabel(img.category);

        return `                    <figure class="gallery-item" data-category="${img.category}" onclick="openLightbox('images/gallery/${img.name}', '${escapeHtml(img.title)}')">
                        <div class="gallery-media">
                            <img src="images/gallery/${img.name}" alt="${escapeHtml(img.alt)}"${lazyAttr}${widthAttr}${heightAttr}>
                        </div>
                        <figcaption class="gallery-caption">
                            <div class="gallery-badge-row">
                                <span class="gallery-badge">${escapeHtml(categoryLabel)}</span>
                                ${img.date ? `<span class="gallery-meta-date">${escapeHtml(img.date)}</span>` : ''}
                            </div>
                            <h2 class="gallery-card-title">${escapeHtml(img.title)}</h2>
                            ${img.specs ? `<p class="gallery-card-desc">${escapeHtml(img.specs)}</p>` : ''}
                            ${img.route ? `<div class="gallery-card-route"><i class="fas fa-route"></i> ${escapeHtml(img.route)}</div>` : ''}
                        </figcaption>
                    </figure>`;
    }

    // Requirement 2: Full gallery to gallery.html, 4 diverse featured logs (one per category) to index.html
    const galleryHtmlSegment = images.map((img, idx) => renderCard(img, idx)).join('\n');
    const featured = [];
    for (const cat of ['home', 'bike', 'office', 'packing']) {
        const match = (cat === 'home' && images.find(i => i.name === 'Home-shifiting-Chennai.jpeg'))
            || images.find(i => i.category === cat && !featured.includes(i));
        if (match) featured.push(match);
    }
    for (const img of images) {
        if (featured.length >= 4) break;
        if (!featured.includes(img)) featured.push(img);
    }
    const indexHtmlSegment = featured.map((img, idx) => renderCard(img, idx)).join('\n');

    // Requirement 3: Single JSON-LD ImageGallery block linked to "@id": "https://ultrapropackers.in/#organization"
    const imageGallerySchema = {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        '@id': 'https://ultrapropackers.in/gallery.html#gallery',
        'name': 'Ultra Pro Packers and Movers Work Gallery',
        'description': 'On-site relocation project logs, bike transport packaging, office shifting, and household goods transit across Chennai and Tamil Nadu.',
        'url': 'https://ultrapropackers.in/gallery.html',
        'publisher': {
            '@id': 'https://ultrapropackers.in/#organization'
        },
        'associatedMedia': images.map(img => {
            const item = {
                '@type': 'ImageObject',
                'contentUrl': `https://ultrapropackers.in/images/gallery/${img.name}`,
                'name': img.title,
                'description': img.alt
            };
            if (img.specs || img.route) {
                item.caption = [img.route, img.specs].filter(Boolean).join(' — ');
            }
            if (img.width) item.width = `${img.width} px`;
            if (img.height) item.height = `${img.height} px`;
            return item;
        })
    };

    const schemaHtmlSegment = `    <script type="application/ld+json">\n${JSON.stringify(imageGallerySchema, null, 2).split('\n').map(l => '    ' + l).join('\n')}\n    </script>`;

    // Marker replacement helper
    function replaceMarkers(filePath, startMarker, endMarker, segmentHtml) {
        if (!fs.existsSync(filePath)) {
            console.warn(`File not found: ${filePath}`);
            return;
        }

        let content = fs.readFileSync(filePath, 'utf8');
        const startIndex = content.indexOf(startMarker);
        const endIndex = content.indexOf(endMarker);

        if (startIndex === -1 || endIndex === -1) {
            console.error(`Markers [${startMarker} ... ${endMarker}] not found in file: ${filePath}`);
            return;
        }

        const newContent =
            content.substring(0, startIndex + startMarker.length) +
            '\n' + segmentHtml + '\n' +
            content.substring(endIndex);

        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log(`Successfully updated markers in: ${filePath}`);
    }

    // Update gallery content
    replaceMarkers(INDEX_HTML, '<!-- DYNAMIC_GALLERY_START -->', '<!-- DYNAMIC_GALLERY_END -->', indexHtmlSegment);
    replaceMarkers(GALLERY_HTML, '<!-- DYNAMIC_GALLERY_START -->', '<!-- DYNAMIC_GALLERY_END -->', galleryHtmlSegment);

    // Update gallery schema in gallery.html
    replaceMarkers(GALLERY_HTML, '<!-- DYNAMIC_GALLERY_SCHEMA_START -->', '<!-- DYNAMIC_GALLERY_SCHEMA_END -->', schemaHtmlSegment);

    console.log('Gallery generation and schema integration complete.');
}

buildGallery();
