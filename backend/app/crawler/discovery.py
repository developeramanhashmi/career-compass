from app.crawler.detector import classify_source
from app.crawler.domain import DetectedProvider, SourceDetection
from app.crawler.http import CrawlerHttpClient


async def discover_source(url: str, client: CrawlerHttpClient) -> SourceDetection:
    """Classify directly when possible, otherwise inspect redirects and HTML."""
    direct = classify_source(url)
    if direct.provider is not DetectedProvider.GENERIC:
        return direct
    response = await client.get(url)
    return classify_source(url, final_url=response.url, html=response.text)