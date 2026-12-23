import os
import subprocess

from commitizen import git
from commitizen.config import BaseConfig
from commitizen.cz.conventional_commits.conventional_commits import ConventionalCommitsCz
from jinja2 import ChoiceLoader, FileSystemLoader, PackageLoader


def _top_level() -> str:
    return subprocess.run(
        ["git", "rev-parse", "--show-toplevel"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()


class FilterChangelogCz(ConventionalCommitsCz):
    def __init__(self, config: BaseConfig) -> None:
        super().__init__(config)
        self.template_loader = ChoiceLoader(
            [FileSystemLoader(_top_level()), PackageLoader("commitizen", "templates")]
        )

    def filter_commits(self, commits: list[git.GitCommit]) -> list[git.GitCommit]:
        paths = os.environ.get("CZ_FILTER_PATH") or self.config.settings.get("filter_path")
        if not paths:
            return commits
        if isinstance(paths, str):
            paths = [paths]

        pathspecs = [f":(top){path}" for path in paths]
        result = subprocess.run(
            ["git", "-c", "log.showSignature=false", "log", "--format=%H", "--", *pathspecs],
            capture_output=True,
            text=True,
            check=True,
        )
        touched = set(result.stdout.split())

        return [commit for commit in commits if commit.rev in touched]
