#!/usr/bin/env python3
"""Rebuild the tiny sentence ranker with Python's standard library."""

import argparse
import json
import math
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

# Original short paraphrases of public docs, interspersed with synthetic page furniture.
# Authors and source links are recorded in docs/model-notes.md. Order is stable.
CORPUS = [
    ("Linear", "Create an OAuth application and enter its allowed callback URLs."),
    ("Synthetic", "Explore our application platform and discover what teams can build."),
    ("Google Drive", "Enable the Drive API in the Cloud project that owns the OAuth client."),
    ("Synthetic", "See also: authentication, registration, access tokens and partner review."),
    ("Slack", "Choose the managed app that supports the message event your agent needs."),
    ("Shopify", "Collect the merchant's permanent shop domain before generating its custom install link."),
    ("Synthetic", "The following section introduces OAuth concepts and helpful terminology."),
    ("Notion", "The workspace owner must share a page with an internal connection before it can read it."),
    ("Synthetic", "Learn about refresh tokens in the glossary of developer terms."),
    ("Linear", "For an app that only writes comments, request the narrower comments permission."),
    ("Google Drive", "Use the Google Cloud project number when configuring the Picker for per-file access."),
    ("Synthetic", "The platform helps every developer work faster with one modern API."),
    ("Shopify", "Configure the API caller's outbound addresses before installing on an external store."),
    ("Notion", "Select the installation audience while registering the integration; this choice is permanent."),
    ("Synthetic", "Choose your preferred language to browse the documentation."),
    ("Google Drive", "Restricted Drive data processed by a server may require an independent security assessment."),
    ("Synthetic", "OAuth is a protocol for authorizing a third-party application."),
    ("Slack", "Ask a workspace app manager to approve the installation if the customer restricts apps."),
    ("Synthetic", "Browse the changelog for recent developer platform announcements."),
    ("Linear", "Select the app actor when actions should use the application's own identity."),
    ("Shopify", "Submit the public listing for review before distributing through the App Store."),
    ("Synthetic", "If you have feedback about this guide, use the feedback button."),
    ("Google Drive", "Add named test users before they attempt consent on an external app in testing."),
    ("Synthetic", "A callback is also known as a redirect URI."),
    ("Notion", "Set the integration's redirect URI in its OAuth configuration in the developer portal."),
    ("Synthetic", "Open the quick links below to explore our range of products."),
    ("Slack", "Check the app's available scopes before creating an auth config for the pilot."),
    ("Synthetic", "OAuth 2.0 authorization code grant overview and terminology."),
    ("Google Drive", "Confirm a selected file is sufficient before requesting broad restricted access."),
    ("Shopify", "The app's distribution method cannot change after the choice is confirmed."),
    ("Synthetic", "Terms, privacy, API status and developer community links."),
    ("Linear", "Include a PKCE challenge and challenge method in a request that uses the PKCE flow."),
    ("Synthetic", "In OAuth, clients and authorization servers play different roles."),
    ("Notion", "Marketplace review is optional before testing the configured OAuth integration."),
    ("Synthetic", "Access tokens and refresh tokens are two common kinds of credentials."),
    ("Shopify", "The merchant should authorize an installation for the store that will supply pilot data."),
    ("Google Drive", "Use a test account to confirm the consent screen requests the intended Drive scope."),
    ("Synthetic", "Visit our developer forum for discussions about app registrations."),
    ("Slack", "Changing the managed Slack application requires the existing user to reconnect."),
    ("Synthetic", "Documentation home: apps, permissions, scopes, approvals and distribution."),
    ("Notion", "A workspace owner is required to create an internal connection."),
    ("Synthetic", "Subscribe to receive the latest product news in your inbox."),
    ("Linear", "Add the admin scope only if the feature needs administrator-level operations."),
    ("Synthetic", "The SDK is available in several programming languages."),
    ("Shopify", "Test the allowlist against recent requests before turning on enforcement."),
    ("Synthetic", "See the authorization guide in the navigation menu."),
    ("Google Drive", "Register the exact callback from your integration in the OAuth web client settings."),
    ("Synthetic", "Find more examples, release notes, and popular integration tutorials."),
]

# Binary judgements from two Azure annotation jobs; see docs/model-notes.md.
LABELS = "101011010110110101011010" "101011010101101010101010"

# Held out before annotation and fitting. The public source is Strava's Getting Started guide.
HOLDOUT = [
    (1, "A developer must have a Strava subscription before they can create an API application."),
    (0, "Explore our athlete community and stories from developers."),
    (1, "Register your application in your account's API settings."),
    (0, "OAuth allows applications to request authorization from athletes."),
    (1, "New apps start with access limited to the developer's own athlete account."),
    (0, "Read the developer blog for more examples and announcements."),
    (1, "Submit a review request when you need more athletes than the pilot limit allows."),
    (0, "See other topics in the authentication and registration documentation."),
]

# Descriptive linguistic features, with the class direction and strength learned from labels.
# Patterns use the subset of regular expressions shared by Python and JavaScript.
FEATURES = {
    "instruction": r"\b(?:create|enter|enable|choose|collect|use|select|configure|ask|submit|add|set|check|confirm|include|test|register|request|generate|verify|copy|ensure|install)\b",
    "requirement": r"\b(?:must|needs?|requires?|required|mandatory|permanent|cannot|only|limited|exact|eligible)\b",
    "stage": r"\b(?:before|after|until|when|while|first|once|prior to)\b",
    "client_setup": r"\b(?:client|registration|register|registering|developer portal|api settings|auth config|dashboard)\b",
    "permission": r"\b(?:scope|scopes|permissions?|access|read|write|consent)\b",
    "callback": r"\b(?:redirect|callback|uri|url|pkce|challenge)\b",
    "gatekeeper": r"\b(?:owners?|admins?|administrators?|manager|merchant|customer|athlete|partner|reviewer)\b",
    "review": r"\b(?:approvals?|approve|reviews?|audits?|assessment|allowlist|verification|subscription|subscriber|paid|invitation)\b",
    "pilot": r"\b(?:pilot|testing|test|trial|quota|limited|limit|sandbox|external|per-file|single)\b",
    "specific_place": r"\b(?:settings|project|workspace|store|marketplace|portal|console|organi[sz]ation)\b",
    "specific_object": r"\b(?:domain|addresses|audience|named|method|screen|identity|installation|distribution|credentials|token|account)\b",
    "practical_result": r"\b(?:grant|reconnect|share|match|reach|restricts|restricted|installed|confirm|configured|permitted|choose|chosen)\b",
    "navigation": r"\b(?:explore|browse|learn|discover|see also|see other|quick links|more examples|navigation|glossary|changelog|subscribe|release notes|developer forum|blog|documentation home)\b",
    "editorial": r"\b(?:introduces|overview|terminology|concepts|feedback|stories|announcements|section|community|following|tutorials|guide below)\b",
    "definition": r"\b(?:is a protocol|also known as|mechanism|common kinds|play different roles|allows applications|open standard|is a framework)\b",
    "promotion": r"\b(?:news|modern|faster|seamless|popular|product news|languages|feedback|ecosystem)\b",
}

def make_jobs():
    jobs = []
    for start in range(0, len(CORPUS), 24):
        examples = "\n".join(f"{offset + 1}. {text}" for offset, (_, text) in enumerate(CORPUS[start:start+24]))
        task = (
            "Independently annotate these sentences from public integration guides and synthetic distractors. "
            "The reader wants to connect their first customer using an OAuth provider. "
            "Mark 1 for a concrete registration, permission, verification, eligibility, distribution, "
            "configuration, consent or human handoff instruction or condition. Mark 0 for navigation, "
            "general OAuth definitions, generic marketing and irrelevant instructions such as choosing docs language. "
            "Reply only with exactly 24 digits, one 1 or 0 per line item, in the original order. No spaces or prose.\n"
            + examples
        )
        jobs.append({"model": "gpt-6.2-sol", "task": task})
    return jobs

def vector(text):
    return [float(re.search(pattern, text.lower(), flags=re.ASCII) is not None) for pattern in FEATURES.values()]

def predict(weights, bias, x):
    margin = max(-60, min(60, bias + sum(v * w for v, w in zip(x, weights))))
    return 1 / (1 + math.exp(-margin))

def train():
    if len(LABELS) != len(CORPUS) or set(LABELS) != {"0", "1"}:
        raise ValueError("Recorded annotations must match the training corpus")
    labels = list(map(int, LABELS))
    x = [vector(text) for _, text in CORPUS]
    n = len(x)
    weights = [0.0] * len(FEATURES)
    bias = 0.0
    for _ in range(1200):
        errors = [predict(weights, bias, row) - y for row, y in zip(x, labels)]
        grad = [sum(err * row[j] for err, row in zip(errors, x)) / n + 0.034 * w
                for j, w in enumerate(weights)]
        weights = [w - 0.35 * g for w, g in zip(weights, grad)]
        bias -= 0.35 * sum(errors) / n
    data = {"version": 1, "bias": round(bias, 7), "features": [
        {"name": name, "pattern": pattern, "weight": round(weight, 7)}
        for (name, pattern), weight in zip(FEATURES.items(), weights)]}
    path = ROOT / "core/research-weights.json"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
    scores = [(label, round(predict(weights, bias, vector(text)), 3)) for label, text in HOLDOUT]
    print(json.dumps({"training": n, "actionable": sum(labels), "holdout": scores,
                      "correctAtHalf": sum(label == (score >= .5) for label, score in scores)}))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--jobs", action="store_true", help="print the two optional Azure annotation prompts")
    args = parser.parse_args()
    if args.jobs:
        print(json.dumps(make_jobs()))
    else:
        train()
