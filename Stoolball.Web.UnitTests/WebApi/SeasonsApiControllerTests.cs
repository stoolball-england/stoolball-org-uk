using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Stoolball.Competitions;
using Stoolball.Data.Abstractions;
using Stoolball.Matches;
using Stoolball.Web.WebApi;
using Xunit;

namespace Stoolball.Web.UnitTests.WebApi
{
    public class SeasonsApiControllerTests
    {
        private readonly Mock<ISeasonDataSource> _seasonDataSource = new();
        private CompetitionFilter? _filterUsed;

        public SeasonsApiControllerTests()
        {
            _seasonDataSource.Setup(x => x.ReadSeasons(It.IsAny<CompetitionFilter>()))
                .Callback<CompetitionFilter>(f => _filterUsed = f)
                .ReturnsAsync(new List<Season>());
        }

        private SeasonsApiController CreateController() => new(_seasonDataSource.Object);

        [Fact]
        public void Null_season_data_source_throws_ArgumentNullException()
        {
            Assert.Throws<ArgumentNullException>(() => new SeasonsApiController(null!));
        }

        [Fact]
        public async Task Query_is_passed_to_data_source()
        {
            var controller = CreateController();

            await controller.Autocomplete("example", ["LeagueMatch"]);

            Assert.Equal("example", _filterUsed!.Query);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData(" ")]
        [InlineData("\t ")]
        public async Task Missing_or_whitespace_query_returns_BadRequest_without_querying(string? query)
        {
            var controller = CreateController();

            var result = await controller.Autocomplete(query, ["LeagueMatch"]);

            Assert.IsType<BadRequestResult>(result.Result);
            _seasonDataSource.Verify(x => x.ReadSeasons(It.IsAny<CompetitionFilter>()), Times.Never);
        }

        [Fact]
        public async Task Query_is_trimmed()
        {
            var controller = CreateController();

            await controller.Autocomplete("  example league ", ["LeagueMatch"]);

            Assert.Equal("example league", _filterUsed!.Query);
        }

        public static TheoryData<string[]?> MissingMatchTypes => [null, [], ["NotAMatchType", null!]];

        [Theory]
        [MemberData(nameof(MissingMatchTypes))]
        public async Task Missing_or_invalid_matchType_returns_BadRequest_without_querying(string[]? matchType)
        {
            var controller = CreateController();

            var result = await controller.Autocomplete("example", matchType);

            Assert.IsType<BadRequestResult>(result.Result);
            _seasonDataSource.Verify(x => x.ReadSeasons(It.IsAny<CompetitionFilter>()), Times.Never);
        }

        [Fact]
        public async Task Valid_match_types_are_filtered_ignoring_case_and_invalid_or_null_types_are_ignored()
        {
            var controller = CreateController();

            await controller.Autocomplete("example", matchType: ["leaguematch", "NotAMatchType", null!, "KnockoutMatch"]);

            Assert.Equal([MatchType.LeagueMatch, MatchType.KnockoutMatch], _filterUsed!.MatchTypes);
        }

        [Fact]
        public async Task No_seasons_returns_empty_suggestions()
        {
            var controller = CreateController();

            var result = await controller.Autocomplete("example", matchType: ["LeagueMatch"]);

            Assert.Empty(result.Value!.suggestions);
        }

        [Fact]
        public async Task Each_season_becomes_a_suggestion_with_full_name_and_season_id_as_data()
        {
            var first = new Season { SeasonId = Guid.NewGuid(), FromYear = 2025, UntilYear = 2026, Competition = new Competition { CompetitionName = "Example league" } };
            var second = new Season { SeasonId = Guid.NewGuid(), FromYear = 2026, UntilYear = 2026, Competition = new Competition { CompetitionName = "Other league" } };
            _seasonDataSource.Setup(x => x.ReadSeasons(It.IsAny<CompetitionFilter>())).ReturnsAsync([first, second]);
            var controller = CreateController();

            var result = await controller.Autocomplete("example", matchType: ["LeagueMatch"]);

            var suggestions = result.Value!.suggestions.ToList();
            Assert.Equal(2, suggestions.Count);
            Assert.Equal(first.SeasonFullName(), suggestions[0].value);
            Assert.Equal(first.SeasonId.ToString(), suggestions[0].data);
            Assert.Equal(second.SeasonFullName(), suggestions[1].value);
            Assert.Equal(second.SeasonId.ToString(), suggestions[1].data);
        }
    }
}
