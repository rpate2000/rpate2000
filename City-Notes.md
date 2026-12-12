# Contribution City

The date range and totals are a snapshot of GitHub’s public contribution calendar. The builder associates the rendered day cells and exact contribution-count tooltips, then refuses to render if the days are not contiguous or the sum disagrees with GitHub’s displayed total. A calendar contribution is a unit counted by GitHub, not necessarily a commit; no repository or event type is inferred. The graphic does not include private contribution details or create extra contribution activity.

The isometric map assigns a plot to every date and a separate building to each reported contribution. The lower panel is a magnified copy of recent active dates, not additional activity. The SVG is static data with a short decorative sky animation in supported browsers, and respects reduced-motion preferences. GitHub’s native graph remains intact.

[Source profile](https://github.com/rpate2000) · [Published daily counts](contribution-days.csv) · [Renderer](build-city.py)

To refresh manually, supply the public contribution-calendar HTML fragment to `python build-city.py path/to/calendar.html`. The renderer writes the SVG and CSV; update the README’s snapshot date range and counts if they changed.
