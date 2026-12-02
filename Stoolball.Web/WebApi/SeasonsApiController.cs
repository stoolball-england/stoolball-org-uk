using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Stoolball.Competitions;
using Stoolball.Data.Abstractions;
using Stoolball.Matches;

namespace Stoolball.Web.WebApi
{
    public class SeasonsApiController : ControllerBase
    {
        private readonly ISeasonDataSource _seasonDataSource;

        public SeasonsApiController(ISeasonDataSource seasonDataSource) : base()
        {
            _seasonDataSource = seasonDataSource ?? throw new ArgumentNullException(nameof(seasonDataSource));
        }

        [HttpGet]
        [Route("api/seasons/autocomplete")]
        public async Task<ActionResult<AutocompleteResultSet>> Autocomplete([FromQuery] string? query = null, [FromQuery] string[]? matchType = null)
        {
            if (string.IsNullOrWhiteSpace(query))
            {
                return BadRequest();
            }

            var matchTypes = (matchType ?? []).Select(x => Enum.TryParse<MatchType>(x, true, out var parsedType) ? parsedType : (MatchType?)null).OfType<MatchType>().ToList();
            if (matchTypes.Count == 0)
            {
                return BadRequest();
            }

            var competitionQuery = new CompetitionFilter { Query = query.Trim() };
            competitionQuery.MatchTypes.AddRange(matchTypes);

            var seasons = await _seasonDataSource.ReadSeasons(competitionQuery).ConfigureAwait(false);
            return new AutocompleteResultSet
            {
                suggestions = seasons.Select(x => new AutocompleteResult
                {
                    value = x.SeasonFullName(),
                    data = x.SeasonId.ToString()
                })
            };
        }
    }
}