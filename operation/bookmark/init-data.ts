import {getInstanceByShortCut} from '../../service';
import {Bookmark, BookmarkTagValue, BookmarkTag, BookmarkSummary} from '../../models';
import {SyncOptions} from 'sequelize';

const urls = `https://conviva.atlassian.net/wiki/spaces/CW1/pages/2652143921/New+Luigi+Service+for+New+Data+Model
https://en.wikipedia.org/wiki/Foreign_key
https://conviva.atlassian.net/wiki/spaces/CPT/pages/2711257101/Engagement+Report+Analysis#Solution-Proposal
https://cloud.google.com/looker/docs/what-is-lookml
https://deerchao.cn/tutorials/regex/regex.htm
https://www.cantorsparadise.com/rsa-algorithm-in-depth-mathematical-walk-through-3bf33759022a
https://people.csail.mit.edu/rivest/Rsapaper.pdf
https://conviva.atlassian.net/wiki/spaces/WEB/pages/2609971228/Login+Flow+in+Pulse
https://www.rfc-editor.org/rfc/rfc7516.html
https://conviva.atlassian.net/wiki/spaces/WEB/pages/1600225745/Setup+on+M1
https://conviva.atlassian.net/wiki/spaces/WEB/pages/318931491/SSOs
https://conviva.atlassian.net/wiki/spaces/dev/pages/2545910075/Video+on+ECO+ODP+stack
https://zhuanlan.zhihu.com/p/259706781
https://datatracker.ietf.org/doc/html/rfc7231
https://conviva.atlassian.net/wiki/spaces/DSMM/pages/2103608927/Flow+Definition#Definition-in-New-Data-Model.1
https://e.math.cornell.edu/people/belk/numbertheory/NumberTheoryPolynomials.pdf
https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf
https://csrc.nist.gov/News/2023/nist-updates-fips-197-advanced-encryption-standard
https://datatracker.ietf.org/doc/html/rfc3447
https://dev-61903620-admin.okta.com/admin/dashboard
https://conviva.atlassian.net/wiki/spaces/~mpfeiffer/pages/16074132/OKTA+User+Guide
https://conviva.atlassian.net/wiki/spaces/APP/pages/2616885495/Next+Generation+Data+Model
https://conviva.atlassian.net/wiki/spaces/WEB/pages/318931491/SSO
https://people.csail.mit.edu/rivest/Rsapaper.pdf
https://datatracker.ietf.org/doc/html/rfc8017
https://goggleheadedhacker.com/blog/post/reversing-crypto-functions-aes
https://datatracker.ietf.org/doc/html/rfc8017
https://zhuanlan.zhihu.com/p/580299340
https://en.wikipedia.org/wiki/Advanced_Encryption_Standard
https://cryptobook.nakov.com/digital-signatures/rsa-sign-verify-examples
https://conviva.atlassian.net/wiki/spaces/APP/pages/2036007533/App+Pulse+-+Runbook
https://regexper.com/`;

export async function syncTablesOfBookmark(options?: SyncOptions) {
  const sequelize = await getInstanceByShortCut({
    models: [Bookmark, BookmarkTagValue, BookmarkTag, BookmarkSummary],
  });
  sequelize.sync(options);
}
