({
    log: function (msg) {
        try {
            /* eslint-disable no-console */
            console.log('[CandidateFormHost]', msg);
            /* eslint-enable no-console */
        } catch (e) {
            // no-op
        }
    }
});
