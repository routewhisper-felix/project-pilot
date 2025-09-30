import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { artifacts } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { getUserOrNull, assertUserCanAccessArtifact } from '@/server/auth/authorize';

export const runtime = 'nodejs';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  // Simple authorization: user must belong to the artifact's workspace
  const user = await getUserOrNull();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const allowed = await assertUserCanAccessArtifact(user.id, params.id);
  if (!allowed) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const [row] = await db
    .select({ title: artifacts.title, contentMd: artifacts.contentMd })
    .from(artifacts)
    .where(eq(artifacts.id, params.id));
  if (!row) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const { width, height } = page.getSize();
  const margin = 50;
  const fontSize = 12;
  const text = `${row.title || ''}\n\n${row.contentMd || ''}`;

  const lines = font
    .splitTextIntoLines(text)
    .flatMap((l) => font.splitTextIntoLines(l));

  let y = height - margin;
  for (const line of lines) {
    if (y < margin) {
      y = height - margin;
      doc.addPage();
    }
    page.drawText(line, { x: margin, y, size: fontSize, font });
    y -= fontSize + 4;
  }

  const pdfBytes = await doc.save();
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="artifact-${params.id}.pdf"`,
    },
  });
}


