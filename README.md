Yakuake is a drop-down terminal emulator based on KDE Konsole technology.


It's a KDE Extragear application released under GPL v2, GPL v3 or any later
version accepted by the membership of KDE e.V.

The current maintainer of Yakuake is Eike Hein <hein@kde.org>.


The Yakuake website is located at https://apps.kde.org/yakuake

Report bugs and wishes at https://bugs.kde.org/

You can browse the latest and older sources at https://invent.kde.org/utilities/yakuake


### Basic build and installation instructions:

1. Download the source code or clone this repository
2. `cd` to the source code folder
3. `mkdir build`
4. `cd build`
5. `cmake ../` - defaults to `/usr/local` as installation path on UNIX ([docs](https://cmake.org/cmake/help/latest/variable/CMAKE_INSTALL_PREFIX.html)), optionally use `-DCMAKE_INSTALL_PREFIX=<path to install to>`
6. `make`
7. `sudo make install`

To remove use `sudo make uninstall`

For more, please see the KDE Techbase wiki (https://techbase.kde.org/) and
the CMake documentation (at https://www.cmake.org/).

### Fork releases

Pull requests build a Debian 13 amd64 package. Pushes to `master` also publish
the package and a source archive as a GitHub release, starting at `1.0.0`.
Subsequent releases use PR `semver:major`, `semver:minor`, or `semver:patch`
labels and recognized merge branch names; other changes increment the patch
version. Releases include an SPDX SBOM, GitHub attestations, and keyless
Cosign signatures.

When opening a pull request, select a type in the PR template to apply the
matching version label and security checklist.

The package uses Debian 13's Qt/KDE libraries and the Konsole KPart; it is not
a portable package for other distributions or Debian versions. Install it
with `sudo apt install ./yakuake-fork_VERSION_debian13_amd64.deb`. The
`yakuake-fork` package conflicts with and replaces the distribution's
`yakuake` package.

To install the repository-managed Git hooks, run `bash .githooks/setup.sh`.
They require Gitleaks for staged secret scanning. VS Code's personal
`.vscode/settings.json` is ignored, while shared tasks and extension
recommendations are tracked.
