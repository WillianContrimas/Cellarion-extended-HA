# Release checklist

1. Review the [HACS requirements](https://www.hacs.xyz/docs/publish/integration/), license and third-party notices. Check the repository description and topics.
2. Run the offline checks and the GitHub Validate workflow. Resolve all HACS and Hassfest errors without ignoring checks.
3. Test the HACS custom repository on a clean installation. Verify the upgrade path, sensor, cards, camera and confirmation screens. Use a test cellar for writes.
4. Keep the manifest version, dashboard resource URL, Git tag and release notes in sync. Publish a full GitHub release after validation.
5. For inclusion in the default catalog, the owner or a major contributor should follow [the HACS submission process](https://www.hacs.xyz/docs/publish/include/) and submit an editable pull request to the integration list in hacs/default.
