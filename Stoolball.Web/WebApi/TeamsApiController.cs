using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Stoolball.Data.Abstractions;
using Stoolball.Teams;
using Umbraco.Extensions;

namespace Stoolball.Web.WebApi
{
    public class TeamsApiController : ControllerBase
    {
        private readonly ITeamDataSource _teamDataSource;

        public TeamsApiController(ITeamDataSource teamDataSource) :
            base()
        {
            _teamDataSource = teamDataSource ?? throw new ArgumentNullException(nameof(teamDataSource));
        }

        [HttpGet]
        [Route("api/teams/autocomplete")]
        public async Task<ActionResult<AutocompleteResultSet>> Autocomplete([FromQuery] string? query, [FromQuery] string[] not, [FromQuery] string[]? teamType, [FromQuery] bool includeClubTeams = true, [FromQuery] AutoCompleteDataType data = AutoCompleteDataType.Id)
        {
            if (not is null)
            {
                throw new ArgumentNullException(nameof(not));
            }

            if (string.IsNullOrWhiteSpace(query))
            {
                return BadRequest();
            }

            var teamTypes = (teamType ?? []).Select(x => Enum.TryParse<TeamType>(x, out var parsedType) ? parsedType : (TeamType?)null).OfType<TeamType>().ToList();
            if (teamTypes.Count == 0)
            {
                return BadRequest();
            }

            var teamQuery = new TeamFilter { Query = query.Trim() };
            teamQuery.IncludeClubTeams = includeClubTeams;
            teamQuery.TeamTypes.AddRange(teamTypes.Select(x => (TeamType?)x));

            foreach (var guid in not)
            {
                if (guid == null) continue;

                try
                {
                    teamQuery.ExcludeTeamIds.Add(new Guid(guid));
                }
                catch (FormatException)
                {
                    // ignore that one
                }
            }

            var teams = await _teamDataSource.ReadTeams(teamQuery).ConfigureAwait(false);
            return new AutocompleteResultSet
            {
                suggestions = teams.Select(x => new AutocompleteResult
                {
                    value = x.UntilYear.HasValue ? x.TeamName + " (no longer active)" : x.TeamName,
                    data = data == AutoCompleteDataType.Id ? x.TeamId.ToString() : x.TeamRoute.TrimStart("/teams/")
                })
            };
        }
    }
}