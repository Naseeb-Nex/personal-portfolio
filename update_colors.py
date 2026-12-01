import os

def replace_in_files():
    # Mapping of old orange/accent values to the new spectrum variable
    # We use var(--hero-accent-color) or --gradient-spectrum where appropriate
    replacements = {
        '#FF5A00': 'var(--hero-accent-color)',
        '#ff5a00': 'var(--hero-accent-color)',
        '#E65100': 'var(--spectrum-coral)',
        '#5A1A00': 'var(--spectrum-red)',
        '#FFC107': 'var(--spectrum-teal)', # approximate mapping for gradient steps
        'var(--primary-orange)': 'var(--hero-accent-color)',
        'var(--accent-color)': 'var(--hero-accent-color)',
    }

    # Files to process (skipping navbar)
    # Using find to get all relevant tsx/css files
    files = []
    for root, dirs, filenames in os.walk('apps/web/src'):
        if 'navbar' in root: continue
        for f in filenames:
            if f.endswith(('.tsx', '.css')):
                files.append(os.path.join(root, f))
    
    for path in files:
        with open(path, 'r') as f:
            content = f.read()
        
        new_content = content
        for old, new in replacements.items():
            new_content = new_content.replace(old, new)
        
        if new_content != content:
            with open(path, 'w') as f:
                f.write(new_content)
            print(f"Updated {path}")

replace_in_files()
