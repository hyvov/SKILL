"""Copy the working template into a new, empty project directory."""
import argparse
import shutil
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    destination = args.destination.expanduser().resolve()
    template = Path(__file__).resolve().parents[1] / 'assets' / 'template'
    if destination.exists() and any(destination.iterdir()):
        parser.error(f'Destination must be empty: {destination}')
    shutil.copytree(template, destination, dirs_exist_ok=True)
    print(destination)
    print('Edit config.json and image assets, then run npm install and npm run stills.')

if __name__ == '__main__':
    main()
