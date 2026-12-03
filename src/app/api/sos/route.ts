
import { NextResponse } from 'next/server';
import { addSOS, getSOS } from '@/lib/store';
import { analyzeSOS } from '@/lib/ai';

export async function GET() {
          const data = getSOS();
          return NextResponse.json({ success: true, count: data.length, data });
}

export async function POST(req: Request) {
          try {
                    const body = await req.json();
                    const { lat, lng, message, battery, isOffline } = body;

                    // AI Classification
                    const { priority, category } = analyzeSOS(message);

                    const sos = addSOS({
                              lat,
                              lng,
                              message,
                              battery,
                              isOffline,
                              priority,
                              category,
                    });

                    return NextResponse.json({ success: true, data: sos });
          } catch (error) {
                    return NextResponse.json({ success: false, error: 'Invalid Data' }, { status: 400 });
          }
}

export async function PATCH(req: Request) {
          try {
                    const { id, status } = await req.json();
                    const { updateSOS } = require('@/lib/store');
                    const updated = updateSOS(id, { status });
                    if (updated) {
                              return NextResponse.json({ success: true, data: updated });
                    }
                    return NextResponse.json({ success: false, error: 'Not Found' }, { status: 404 });
          } catch (error) {
                    return NextResponse.json({ success: false, error: 'Invalid Data' }, { status: 400 });
          }
}
