from app.crawler.adapters.ashby import AshbyAdapter
from app.crawler.adapters.base import BaseAdapter, UnsupportedAdapter
from app.crawler.adapters.generic import GenericAdapter
from app.crawler.adapters.greenhouse import GreenhouseAdapter
from app.crawler.adapters.lever import LeverAdapter
from app.crawler.adapters.workday import WorkdayAdapter
from app.crawler.domain import DetectedProvider


class AdapterRegistry:
    def __init__(self) -> None:
        implemented: list[BaseAdapter] = [GreenhouseAdapter(), LeverAdapter(), AshbyAdapter(), WorkdayAdapter(), GenericAdapter()]
        self._adapters = {adapter.provider: adapter for adapter in implemented}
        for provider in (DetectedProvider.SMARTRECRUITERS, DetectedProvider.ICIMS, DetectedProvider.LINKEDIN, DetectedProvider.UNKNOWN):
            self._adapters[provider] = UnsupportedAdapter(provider)

    def get(self, provider: DetectedProvider) -> BaseAdapter:
        return self._adapters.get(provider, self._adapters[DetectedProvider.UNKNOWN])