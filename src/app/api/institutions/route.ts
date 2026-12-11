import { NextResponse } from 'next/server';
import { createDbInstitution, listDbInstitutions } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const institutions = await listDbInstitutions();
  return NextResponse.json({ success: true, institutions });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const type = body.type || 'College';

    if (!name) {
      return NextResponse.json({ success: false, error: 'Institution name required.' }, { status: 400 });
    }

    const institution = await createDbInstitution({
      name,
      type,
      city: typeof body.city === 'string' ? body.city : undefined,
      state: typeof body.state === 'string' ? body.state : undefined,
    });

    return NextResponse.json({ success: true, institution });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create institution.' },
      { status: 500 }
    );
  }
}
