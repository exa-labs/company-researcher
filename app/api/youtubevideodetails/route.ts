import { NextRequest, NextResponse } from 'next/server';

// YouTube video IDs are 11 characters of [A-Za-z0-9_-]. The UI asks for at
// most 10 videos (fetchyoutubevideos uses numResults: 10).
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const MAX_VIDEO_IDS = 10;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const videoIds = (searchParams.get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => VIDEO_ID.test(id))
    .slice(0, MAX_VIDEO_IDS);

  if (videoIds.length === 0) {
    return NextResponse.json({ error: 'Video IDs are required' }, { status: 400 });
  }

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.searchParams.set('part', 'snippet,statistics');
    url.searchParams.set('id', videoIds.join(','));
    url.searchParams.set('key', process.env.YOUTUBE_API_KEY ?? '');

    const response = await fetch(url, { next: { revalidate: 3600 } }); // Cache for 1 hour
    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch video details' }, { status: 502 });
    }

    const data = await response.json();
    
    const formattedData: Record<string, any> = {};
    
    (data.items ?? []).forEach((item: any) => {
      formattedData[item.id] = {
        title: item.snippet.title,
        viewCount: item.statistics.viewCount,
        publishedAt: item.snippet.publishedAt,
        channelTitle: item.snippet.channelTitle,
      };
    });

    return NextResponse.json(formattedData);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch video details' }, { status: 500 });
  }
}
