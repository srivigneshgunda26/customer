import os
import sys
import urllib.request
import zipfile
import shutil

NODE_VERSION = "v20.11.1"
ZIP_URL = f"https://nodejs.org/dist/{NODE_VERSION}/node-v20.11.1-win-x64.zip"
WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
BIN_DIR = os.path.join(WORKSPACE_DIR, "bin")
ZIP_PATH = os.path.join(WORKSPACE_DIR, "node_portable.zip")
NODEJS_DIR = os.path.join(BIN_DIR, "nodejs")

def report_progress(block_num, block_size, total_size):
    read_so_far = block_num * block_size
    if total_size > 0:
        percent = min(100, (read_so_far * 100) // total_size)
        sys.stdout.write(f"\rDownloading Node.js: {percent}% ({read_so_far // (1024*1024)}MB / {total_size // (1024*1024)}MB)")
        sys.stdout.flush()
    else:
        sys.stdout.write(f"\rDownloading Node.js: {read_so_far // 1024} KB...")
        sys.stdout.flush()

def main():
    if not os.path.exists(BIN_DIR):
        os.makedirs(BIN_DIR)

    if os.path.exists(NODEJS_DIR):
        print(f"Portable Node.js already exists at {NODEJS_DIR}")
        node_exe = os.path.join(NODEJS_DIR, "node.exe")
        if os.path.exists(node_exe):
            print("Verified node.exe is present.")
            return

    print(f"Downloading Node.js from {ZIP_URL}...")
    try:
        urllib.request.urlretrieve(ZIP_URL, ZIP_PATH, report_progress)
        print("\nDownload complete! Extracting files...")
    except Exception as e:
        print(f"\nFailed to download Node.js: {e}")
        sys.exit(1)

    try:
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(BIN_DIR)
        print("Extraction complete.")
    except Exception as e:
        print(f"Failed to extract zip file: {e}")
        if os.path.exists(ZIP_PATH):
            os.remove(ZIP_PATH)
        sys.exit(1)

    # Clean up zip
    if os.path.exists(ZIP_PATH):
        os.remove(ZIP_PATH)

    # Rename extracted directory
    extracted_folder_name = f"node-{NODE_VERSION}-win-x64"
    extracted_folder_path = os.path.join(BIN_DIR, extracted_folder_name)
    
    if os.path.exists(extracted_folder_path):
        if os.path.exists(NODEJS_DIR):
            shutil.rmtree(NODEJS_DIR)
        os.rename(extracted_folder_path, NODEJS_DIR)
        print(f"Portable Node.js successfully set up at: {NODEJS_DIR}")
    else:
        print(f"Error: Expected folder {extracted_folder_name} was not found after extraction.")
        sys.exit(1)

if __name__ == "__main__":
    main()
