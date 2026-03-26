const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const imagesDir = path.join(__dirname, '../public/images');
const outputDir = path.join(__dirname, '../public/images-optimized');

// Create output directory if it doesn't exist
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const optimizeImage = async (filename) => {
    const inputPath = path.join(imagesDir, filename);
    const ext = path.extname(filename).toLowerCase();
    const baseName = path.basename(filename, ext);
    const outputPath = path.join(outputDir, `${baseName}.webp`);

    try {
        const stats = fs.statSync(inputPath);
        const originalSize = (stats.size / 1024).toFixed(2);

        // Skip if already webp and small
        if (ext === '.webp' && stats.size < 50000) {
            console.log(`✓ Skipping ${filename} (already optimized)`);
            return;
        }

        // Optimize based on image type
        let sharpInstance = sharp(inputPath);

        // Get image metadata
        const metadata = await sharpInstance.metadata();

        // Determine optimal size and quality
        let width, quality;

        if (filename.includes('service-') || filename.includes('FAQ') || filename.includes('hip_pain')) {
            // Large service images - aggressive optimization
            width = 800;
            quality = 75;
        } else if (filename.includes('stamp')) {
            // Hero body diagram - critical LCP image
            width = 600;
            quality = 80;
        } else if (filename.includes('neck_pain') || filename.includes('Shoulder_pain') ||
            filename.includes('knee') || filename.includes('ankle') ||
            filename.includes('elbow') || filename.includes('wrist') ||
            filename.includes('lowerback')) {
            // Pain point images
            width = 500;
            quality = 78;
        } else if (filename.includes('avatar')) {
            // Small avatars
            width = 80;
            quality = 85;
        } else if (filename.includes('team-')) {
            // Team photos
            width = 400;
            quality = 80;
        } else if (filename.includes('logo')) {
            // Logo
            width = 200;
            quality = 90;
        } else {
            // Default optimization
            width = 600;
            quality = 80;
        }

        // Only resize if image is larger than target
        if (metadata.width > width) {
            sharpInstance = sharpInstance.resize(width, null, {
                fit: 'inside',
                withoutEnlargement: true
            });
        }

        await sharpInstance
            .webp({ quality, effort: 6 })
            .toFile(outputPath);

        const newStats = fs.statSync(outputPath);
        const newSize = (newStats.size / 1024).toFixed(2);
        const savings = ((1 - newStats.size / stats.size) * 100).toFixed(1);

        console.log(`✓ ${filename} → ${baseName}.webp | ${originalSize}KB → ${newSize}KB (${savings}% smaller)`);
    } catch (error) {
        console.error(`✗ Error processing ${filename}:`, error.message);
    }
};

const main = async () => {
    console.log('🚀 Starting image optimization...\n');

    const files = fs.readdirSync(imagesDir).filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
    });

    for (const file of files) {
        await optimizeImage(file);
    }

    console.log('\n✅ Image optimization complete!');
    console.log('\n📝 Next steps:');
    console.log('1. Review optimized images in public/images-optimized/');
    console.log('2. Replace original images with optimized versions');
    console.log('3. Update image references in components if needed');
};

main();
