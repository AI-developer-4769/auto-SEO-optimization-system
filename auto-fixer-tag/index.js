import express from 'express';
import simpleGit from 'simple-git';
import fs from 'fs';
import path from 'path';
import os from 'os';
import bodyParser from 'body-parser';
import { Pinecone } from '@pinecone-database/pinecone';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(bodyParser.json());
const PORT = 3000;

// Pinecone Setup
const pc = new Pinecone({
  apiKey: 'pcsk_6fyasn_9dtNYyaySJX6DHY3z79pkgUkdid5TQrzKvjNeZFcTXeCdfmCLmNKNNzYHM8Z36H'
});
const index = pc.index(
  'testing',
  'https://testing-io05foq.svc.aped-4627-b74a.pinecone.io'
);

const VECTOR_ID = 'vec3';
const NAMESPACE = 'example-namespace';

app.post('/fix-tags', async (req, res) => {
  const { repoURL, token } = req.body;

  if (!repoURL || !token) {
    return res.status(400).json({ error: 'Missing repoURL or token' });
  }

  const tempDir = path.join(os.tmpdir(), `seo-fix-${Date.now()}`);
  const secureURL = repoURL.replace('https://', `https://${token}@`);
  const git = simpleGit();

  try {
    console.log('📦 Cloning repo to:', tempDir);
    await git.clone(secureURL, tempDir);

    // Fetch SEO metadata from Pinecone
    const response = await index.namespace(NAMESPACE).fetch([VECTOR_ID]);
    const metadata = response.records[VECTOR_ID]?.metadata;

    if (!metadata || !metadata.title || !metadata.description || !metadata.keywords) {
      throw new Error('Missing metadata fields in Pinecone record.');
    }

    const clonedGit = simpleGit(tempDir);
    const htmlFilePath = path.join(tempDir, 'public', 'index.html');

    if (fs.existsSync(htmlFilePath)) {
      let htmlContent = fs.readFileSync(htmlFilePath, 'utf-8');

      htmlContent = htmlContent
        .replace(/<title>.*<\/title>/, `<title>${metadata.title}</title>`)
        .replace(
          /<meta name="description" content=".*?" \/>/,
          `<meta name="description" content="${metadata.description}" />`
        )
        .replace(
          /<meta name="keywords" content=".*?" \/>/,
          `<meta name="keywords" content="${metadata.keywords}" />`
        );

      fs.writeFileSync(htmlFilePath, htmlContent, 'utf-8');
      console.log('✅ SEO tags updated in:', htmlFilePath);
    } else {
      return res.status(404).json({ error: 'index.html not found in public directory.' });
    }

    await clonedGit.add('.');
    await clonedGit.commit('🔧 Updated SEO tags from Pinecone metadata');
    await clonedGit.push('origin', 'main');

    res.json({ success: true, message: 'SEO tags updated and pushed to GitHub from Pinecone!' });
  } catch (err) {
    console.error('❌ Error:', err.message || err);
    res.status(500).json({ error: err.message || err });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 SEO Fixer API running at http://localhost:${PORT}`);
});
